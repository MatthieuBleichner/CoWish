import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import type { Product } from '@cowish/shared';
import type { ProductVoteValue } from '@cowish/shared';
import { useTranslation } from 'react-i18next';
import { ProductTile } from './ProductTile';

interface ProductCollectionProps {
  products: Product[];
  language: 'en' | 'fr';
  author?: string;
  onVote?: (productId: string, value: ProductVoteValue) => Promise<void>;
  onComment?: (productId: string, message: string) => Promise<void>;
}

export function ProductCollection({
  products,
  language,
  author = '',
  onVote = async () => undefined,
  onComment = async () => undefined
}: ProductCollectionProps) {
  const { t } = useTranslation();

  if (products.length === 0) {
    return (
      <Paper
        data-testid="products-empty-state"
        variant="outlined"
        sx={{ borderRadius: 3, p: { xs: 3, sm: 6 } }}
      >
        <Typography component="h2" variant="h4" gutterBottom>
          {t('products.emptyTitle')}
        </Typography>
        <Typography color="text.secondary">{t('products.emptyDescription')}</Typography>
      </Paper>
    );
  }

  return (
    <Grid container spacing={{ xs: 2, md: 2.5 }} data-testid="products-grid">
      {products.map(product => (
        <Grid key={product.id} size={{ xs: 12, sm: 6, lg: 4 }}>
          <ProductTile
            product={product}
            language={language}
            author={author}
            onVote={value => onVote(product.id, value)}
            onComment={message => onComment(product.id, message)}
          />
        </Grid>
      ))}
    </Grid>
  );
}
