import { PrismaClient, type ItemAvailability, type LikeValue, type Prisma } from '@prisma/client';

import type { NewProductComment, Product, ProductRepository, ProductVoteValue } from './types.js';
import { logPerformance, now } from '../../shared/performance.js';

const availabilityFromDb: Record<ItemAvailability, Product['availability']> = {
  IN_STOCK: 'in_stock',
  OUT_OF_STOCK: 'out_of_stock',
  UNKNOWN: 'unknown'
};

const availabilityToDb: Record<Product['availability'], ItemAvailability> = {
  in_stock: 'IN_STOCK',
  out_of_stock: 'OUT_OF_STOCK',
  unknown: 'UNKNOWN'
};

const voteFromDb: Record<LikeValue, ProductVoteValue> = { UP: 'up', DOWN: 'down' };
const voteToDb: Record<ProductVoteValue, LikeValue> = { up: 'UP', down: 'DOWN' };

const priceToCents = (price: number): number => Math.round(price * 100);
const priceFromCents = (price: number): number => price / 100;

export class PrismaProductRepository implements ProductRepository {
  public constructor(
    private readonly client: PrismaClient,
    private readonly wishlistId: string
  ) {}

  public async list(): Promise<Product[]> {
    const items = await this.client.item.findMany({
      where: { wishlistId: this.wishlistId },
      include: {
        priceObservations: { orderBy: { checkedAt: 'asc' } },
        likes: true,
        comments: { include: { authorProfile: true } }
      },
      orderBy: { createdAt: 'asc' }
    });
    return items.map(item => this.toProduct(item));
  }

  public async findById(id: string): Promise<Product | undefined> {
    const item = await this.client.item.findFirst({
      where: { id, wishlistId: this.wishlistId },
      include: {
        priceObservations: { orderBy: { checkedAt: 'asc' } },
        likes: true,
        comments: { include: { authorProfile: true } }
      }
    });
    return item ? this.toProduct(item) : undefined;
  }

  public async findBySourceUrl(sourceUrl: string): Promise<Product | undefined> {
    const item = await this.client.item.findFirst({
      where: { sourceUrl, wishlistId: this.wishlistId },
      include: {
        priceObservations: { orderBy: { checkedAt: 'asc' } },
        likes: true,
        comments: { include: { authorProfile: true } }
      }
    });
    return item ? this.toProduct(item) : undefined;
  }

  public async saveVote(
    id: string,
    author: string,
    value: ProductVoteValue,
    now: string
  ): Promise<Product> {
    await this.client.$transaction(async tx => {
      const existing = await tx.like.findUnique({
        where: { itemId_userId: { itemId: id, userId: author } }
      });

      if (existing?.value === voteToDb[value]) {
        await tx.like.delete({ where: { id: existing.id } });
      } else {
        await tx.like.upsert({
          where: { itemId_userId: { itemId: id, userId: author } },
          update: { value: voteToDb[value], createdAt: new Date(now) },
          create: {
            itemId: id,
            userId: author,
            value: voteToDb[value],
            createdAt: new Date(now)
          }
        });
      }

      await tx.wishlistUser.upsert({
        where: { wishlistId_userId: { wishlistId: this.wishlistId, userId: author } },
        update: {},
        create: { wishlistId: this.wishlistId, userId: author, role: 'MEMBER' }
      });
    });

    const updated = await this.findById(id);
    if (!updated) throw new Error('Product disappeared after saving vote');
    return updated;
  }

  public async saveComment(id: string, comment: NewProductComment): Promise<Product> {
    const transactionStartedAt = now();
    await this.client.$transaction(async tx => {
      await tx.comment.create({
        data: {
          id: comment.id,
          itemId: id,
          userId: comment.authorId,
          message: comment.message,
          createdAt: new Date(comment.createdAt)
        }
      });

      await tx.wishlistUser.upsert({
        where: { wishlistId_userId: { wishlistId: this.wishlistId, userId: comment.authorId } },
        update: {},
        create: { wishlistId: this.wishlistId, userId: comment.authorId, role: 'MEMBER' }
      });
    });
    logPerformance('comment.db.transaction', transactionStartedAt);

    const reloadStartedAt = now();
    const updated = await this.findById(id);
    logPerformance('comment.db.reloadProduct', reloadStartedAt);
    if (!updated) throw new Error('Product disappeared after saving comment');
    return updated;
  }

  public async save(product: Product): Promise<void> {
    await this.client.$transaction(async tx => {
      await tx.item.upsert({
        where: { id: product.id },
        update: {
          sourceUrl: product.sourceUrl,
          name: product.name,
          imageUrl: product.imageUrl,
          price: product.price === null ? null : priceToCents(product.price),
          currency: product.currency,
          availability: availabilityToDb[product.availability],
          createdAt: new Date(product.createdAt),
          lastCheckedAt: new Date(product.lastCheckedAt)
        },
        create: {
          id: product.id,
          wishlistId: this.wishlistId,
          sourceUrl: product.sourceUrl,
          name: product.name,
          imageUrl: product.imageUrl,
          price: product.price === null ? null : priceToCents(product.price),
          currency: product.currency,
          availability: availabilityToDb[product.availability],
          createdAt: new Date(product.createdAt),
          lastCheckedAt: new Date(product.lastCheckedAt)
        }
      });
      await tx.priceObservation.deleteMany({ where: { itemId: product.id } });
      if (product.priceHistory.length > 0) {
        await tx.priceObservation.createMany({
          data: product.priceHistory.map(observation => ({
            itemId: product.id,
            price: priceToCents(observation.price),
            currency: observation.currency,
            checkedAt: new Date(observation.checkedAt)
          }))
        });
      }
      await tx.like.deleteMany({ where: { itemId: product.id } });
      if (product.votes.length > 0) {
        await tx.like.createMany({
          data: product.votes.map(vote => ({
            id: vote.id,
            itemId: product.id,
            userId: vote.author,
            value: voteToDb[vote.value],
            createdAt: new Date(vote.createdAt)
          }))
        });
      }
      await tx.comment.deleteMany({ where: { itemId: product.id } });
      if (product.comments.length > 0) {
        await tx.comment.createMany({
          data: product.comments.map(comment => ({
            id: comment.id,
            itemId: product.id,
            userId: comment.authorId,
            message: comment.message,
            createdAt: new Date(comment.createdAt)
          }))
        });
      }

      const participantIds = new Set([
        ...product.votes.map(vote => vote.author),
        ...product.comments.map(comment => comment.authorId)
      ]);
      for (const userId of participantIds) {
        await tx.wishlistUser.upsert({
          where: { wishlistId_userId: { wishlistId: this.wishlistId, userId } },
          update: {},
          create: { wishlistId: this.wishlistId, userId, role: 'MEMBER' }
        });
      }
    });
  }

  private toProduct(
    item: Prisma.ItemGetPayload<{
      include: {
        priceObservations: true;
        likes: true;
        comments: { include: { authorProfile: true } };
      };
    }>
  ): Product {
    return {
      id: item.id,
      sourceUrl: item.sourceUrl,
      name: item.name,
      imageUrl: item.imageUrl,
      price: item.price === null ? null : priceFromCents(item.price),
      currency: item.currency,
      availability: availabilityFromDb[item.availability],
      createdAt: item.createdAt.toISOString(),
      lastCheckedAt: item.lastCheckedAt.toISOString(),
      priceHistory: item.priceObservations.map(observation => ({
        price: priceFromCents(observation.price),
        currency: observation.currency,
        checkedAt: observation.checkedAt.toISOString()
      })),
      votes: item.likes.map(like => ({
        id: like.id,
        author: like.userId,
        value: voteFromDb[like.value],
        createdAt: like.createdAt.toISOString()
      })),
      comments: item.comments.map(comment => ({
        id: comment.id,
        authorId: comment.userId,
        authorName: comment.authorProfile?.firstName ?? 'Unknown',
        message: comment.message,
        createdAt: comment.createdAt.toISOString()
      }))
    };
  }
}
