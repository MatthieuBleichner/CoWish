import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import ThumbDownAltOutlinedIcon from '@mui/icons-material/ThumbDownAltOutlined';
import ThumbUpAltOutlinedIcon from '@mui/icons-material/ThumbUpAltOutlined';
import CommentOutlinedIcon from '@mui/icons-material/CommentOutlined';
import type { Product, ProductVoteValue } from '@cowish/shared';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

interface ProductTileProps {
  product: Product;
  language: 'en' | 'fr';
  author?: string;
  onVote?: (value: ProductVoteValue) => void | Promise<void>;
  onComment?: (message: string) => Promise<void>;
}

export function ProductTile({
  product,
  language,
  author = '',
  onVote = () => undefined,
  onComment = async () => undefined
}: ProductTileProps) {
  const { t } = useTranslation();
  const [comment, setComment] = useState('');
  const [isCommenting, setIsCommenting] = useState(false);
  const [isCommentFormOpen, setIsCommentFormOpen] = useState(product.comments.length > 0);
  const isOutOfStock = product.availability === 'out_of_stock';
  const latestPrice = product.priceHistory.at(-1);
  const previousPrice = product.priceHistory.at(-2);
  const priceChange =
    latestPrice !== undefined &&
    previousPrice !== undefined &&
    latestPrice.currency === previousPrice.currency
      ? latestPrice.price > previousPrice.price
        ? 'increase'
        : latestPrice.price < previousPrice.price
          ? 'drop'
          : undefined
      : undefined;
  const locale = language === 'fr' ? 'fr-FR' : 'en-GB';
  const formatPrice = (price: number, currency: string) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency }).format(price);
  const formatDate = (date: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
      new Date(date)
    );
  const currentVote = author
    ? product.votes.find(vote => vote.author === author)?.value
    : undefined;
  const upVotes = product.votes.filter(vote => vote.value === 'up').length;
  const downVotes = product.votes.filter(vote => vote.value === 'down').length;
  const handleComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = comment.trim();
    if (!message) return;
    setIsCommenting(true);
    try {
      await onComment(message);
      setComment('');
    } finally {
      setIsCommenting(false);
    }
  };
  return (
    <Card
      data-testid={`product-tile-${product.id}`}
      data-out-of-stock={isOutOfStock}
      component="article"
      variant="outlined"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
        borderRadius: 2.5,
        boxShadow: '0 12px 36px rgb(62 52 45 / 7%)',
        filter: isOutOfStock ? 'grayscale(1)' : undefined,
        opacity: isOutOfStock ? 0.3 : 1,
        transition: 'filter 180ms ease, opacity 180ms ease'
      }}
    >
      <Box sx={{ height: { xs: 210, sm: 220 }, position: 'relative', bgcolor: '#eee9df' }}>
        <Box
          data-testid="product-image-link"
          component="a"
          href={product.sourceUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={t('products.viewSource')}
          sx={{ display: 'block', height: '100%', '&:focus-visible': { outline: '3px solid' } }}
        >
          <CardMedia
            component="img"
            image={product.imageUrl}
            alt=""
            sx={{ height: '100%', objectFit: 'cover' }}
          />
        </Box>
        {priceChange ? (
          <Chip
            data-testid={`product-price-${priceChange}`}
            icon={priceChange === 'increase' ? <TrendingUpIcon /> : <TrendingDownIcon />}
            label={t(priceChange === 'increase' ? 'products.priceIncrease' : 'products.priceDrop')}
            size="small"
            sx={{
              position: 'absolute',
              top: 12,
              left: 12,
              bgcolor: 'primary.main',
              color: 'common.white',
              fontWeight: 700,
              boxShadow: '0 5px 20px rgb(40 35 32 / 16%)',
              '& .MuiChip-icon': { color: 'inherit' }
            }}
          />
        ) : null}
        <Chip
          data-testid="product-availability"
          label={t(`products.availability.${product.availability}`)}
          size="small"
          sx={{
            position: 'absolute',
            top: 12,
            right: 12,
            bgcolor: 'rgba(255, 255, 255, 0.92)',
            fontWeight: 700,
            boxShadow: '0 5px 20px rgb(40 35 32 / 10%)'
          }}
        />
      </Box>

      <CardContent
        sx={{ display: 'flex', flex: 1, flexDirection: 'column', p: 2, '&:last-child': { pb: 2 } }}
      >
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}
        >
          <Typography
            data-testid="product-name"
            component="h2"
            variant="h6"
            title={product.name}
            noWrap
            sx={{ minWidth: 0, fontWeight: 700, lineHeight: 1.25 }}
          >
            {product.name}
          </Typography>
          <Typography color="primary.dark" sx={{ flexShrink: 0, fontWeight: 700 }}>
            {product.price !== null && product.currency !== null
              ? formatPrice(product.price, product.currency)
              : t('products.priceUnavailable')}
          </Typography>
        </Stack>

        <Stack component="dl" sx={{ my: 1.25, py: 0.35, borderBlock: 1, borderColor: 'divider' }}>
          <Stack
            component="div"
            direction="row"
            spacing={1.5}
            sx={{ py: 0.2, justifyContent: 'space-between' }}
          >
            <Typography component="dt" variant="caption" color="text.secondary">
              {t('products.added')}
            </Typography>
            <Typography component="dd" variant="caption" sx={{ m: 0, fontWeight: 600 }}>
              {formatDate(product.createdAt)}
            </Typography>
          </Stack>
        </Stack>

        <Stack
          direction="row"
          spacing={0.75}
          sx={{ alignItems: 'center', my: 1 }}
          aria-label={t('products.votes.label')}
        >
          <IconButton
            data-testid="product-vote-up"
            size="small"
            color={currentVote === 'up' ? 'primary' : 'default'}
            aria-label={t('products.votes.up')}
            aria-pressed={currentVote === 'up'}
            onClick={() => void onVote('up')}
          >
            <ThumbUpAltOutlinedIcon fontSize="small" />
          </IconButton>
          <Typography variant="body2">{upVotes}</Typography>
          <IconButton
            data-testid="product-vote-down"
            size="small"
            color={currentVote === 'down' ? 'primary' : 'default'}
            aria-label={t('products.votes.down')}
            aria-pressed={currentVote === 'down'}
            onClick={() => void onVote('down')}
          >
            <ThumbDownAltOutlinedIcon fontSize="small" />
          </IconButton>
          <Typography variant="body2">{downVotes}</Typography>
          {product.comments.length === 0 ? (
            <ButtonBase
              data-testid="product-comments-summary"
              component="button"
              type="button"
              onClick={() => setIsCommentFormOpen(true)}
              aria-expanded={isCommentFormOpen}
              aria-label={t('products.comments.count', { count: 0 })}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                ml: 1.25,
                borderRadius: 1,
                color: 'text.secondary',
                '&:focus-visible': { outline: '2px solid', outlineOffset: 2 }
              }}
            >
              <CommentOutlinedIcon fontSize="small" />
              <Typography variant="body2">0</Typography>
            </ButtonBase>
          ) : null}
        </Stack>

        {product.comments.length > 0 || isCommentFormOpen ? (
          <Stack spacing={1} sx={{ mb: 1.5 }} data-testid="product-comments">
            {product.comments.map(item => (
              <Box key={item.id} sx={{ bgcolor: 'background.default', borderRadius: 1.5, p: 1 }}>
                <Typography variant="caption" sx={{ fontWeight: 700 }}>
                  {item.authorName}
                </Typography>
                <Typography variant="body2">{item.message}</Typography>
              </Box>
            ))}
            <Box component="form" onSubmit={handleComment}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  maxRows={3}
                  value={comment}
                  label={t('products.comments.label')}
                  disabled={isCommenting}
                  onChange={event => setComment(event.target.value)}
                  slotProps={{ htmlInput: { maxLength: 1000 } }}
                />
                <Button type="submit" variant="outlined" disabled={!comment.trim() || isCommenting}>
                  {t('products.comments.submit')}
                </Button>
              </Stack>
            </Box>
          </Stack>
        ) : null}
      </CardContent>
    </Card>
  );
}
