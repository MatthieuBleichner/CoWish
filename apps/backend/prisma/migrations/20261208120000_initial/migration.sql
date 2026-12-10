-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

CREATE TYPE "ItemAvailability" AS ENUM ('IN_STOCK', 'OUT_OF_STOCK', 'UNKNOWN');
CREATE TYPE "LikeValue" AS ENUM ('UP', 'DOWN');
CREATE TYPE "WishlistRole" AS ENUM ('OWNER', 'MEMBER', 'VIEWER');

CREATE TABLE "Wishlist" (
    "id" UUID NOT NULL,
    "ownerId" UUID,
    "shareToken" UUID NOT NULL DEFAULT gen_random_uuid(),
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Wishlist_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WishlistUser" (
    "wishlistId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "role" "WishlistRole" NOT NULL DEFAULT 'MEMBER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WishlistUser_pkey" PRIMARY KEY ("wishlistId", "userId")
);

CREATE TABLE "Item" (
    "id" UUID NOT NULL,
    "wishlistId" UUID NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "price" INTEGER,
    "currency" TEXT,
    "availability" "ItemAvailability" NOT NULL DEFAULT 'UNKNOWN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastCheckedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Item_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PriceObservation" (
    "id" UUID NOT NULL,
    "itemId" UUID NOT NULL,
    "price" INTEGER NOT NULL,
    "currency" TEXT NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PriceObservation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Like" (
    "id" UUID NOT NULL,
    "itemId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "value" "LikeValue" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Like_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Comment" (
    "id" UUID NOT NULL,
    "itemId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Comment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Wishlist_ownerId_idx" ON "Wishlist"("ownerId");
CREATE UNIQUE INDEX "Wishlist_shareToken_key" ON "Wishlist"("shareToken");
CREATE INDEX "WishlistUser_userId_idx" ON "WishlistUser"("userId");
CREATE UNIQUE INDEX "Item_sourceUrl_key" ON "Item"("sourceUrl");
CREATE INDEX "Item_wishlistId_idx" ON "Item"("wishlistId");
CREATE INDEX "PriceObservation_itemId_checkedAt_idx" ON "PriceObservation"("itemId", "checkedAt");
CREATE INDEX "Like_userId_idx" ON "Like"("userId");
CREATE UNIQUE INDEX "Like_itemId_userId_key" ON "Like"("itemId", "userId");
CREATE INDEX "Comment_itemId_createdAt_idx" ON "Comment"("itemId", "createdAt");
CREATE INDEX "Comment_userId_idx" ON "Comment"("userId");

ALTER TABLE "Item" ADD CONSTRAINT "Item_wishlistId_fkey" FOREIGN KEY ("wishlistId") REFERENCES "Wishlist"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PriceObservation" ADD CONSTRAINT "PriceObservation_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Like" ADD CONSTRAINT "Like_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Like" ADD CONSTRAINT "Like_userId_fkey" FOREIGN KEY ("userId") REFERENCES auth.users("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_userId_fkey" FOREIGN KEY ("userId") REFERENCES auth.users("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Wishlist" ADD CONSTRAINT "Wishlist_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES auth.users("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "WishlistUser" ADD CONSTRAINT "WishlistUser_wishlistId_fkey" FOREIGN KEY ("wishlistId") REFERENCES "Wishlist"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WishlistUser" ADD CONSTRAINT "WishlistUser_userId_fkey" FOREIGN KEY ("userId") REFERENCES auth.users("id") ON DELETE RESTRICT ON UPDATE CASCADE;
