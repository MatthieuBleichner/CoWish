import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router-dom';
import { wishlistsQueryOptions } from '../api/wishlists.api';

export function WishlistsPage() {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage === 'fr' ? 'fr' : 'en';
  const wishlistsQuery = useQuery(wishlistsQueryOptions());

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('wishlists.metadataTitle');
  }, [language, t]);

  return (
    <Box component="main" className="products-page" data-testid="wishlists-page">
      <Container maxWidth="lg">
        <Button component={RouterLink} to="/" color="secondary" sx={{ mb: 5 }}>
          {t('wishlists.backHome')}
        </Button>
        <Box className="products-heading" sx={{ mb: 5 }}>
          <Typography className="products-eyebrow" component="p">
            {t('wishlists.eyebrow')}
          </Typography>
          <Typography component="h1">{t('wishlists.title')}</Typography>
          <Typography component="p">{t('wishlists.introduction')}</Typography>
        </Box>

        {wishlistsQuery.isError ? (
          <Alert severity="error" data-testid="wishlists-error">
            <AlertTitle>{t('wishlists.errorTitle')}</AlertTitle>
            {t('wishlists.errorDescription')}
          </Alert>
        ) : wishlistsQuery.isPending ? (
          <Stack className="products-loading" data-testid="wishlists-loading" spacing={2}>
            <CircularProgress aria-label={t('wishlists.loading')} />
            <Typography color="text.secondary">{t('wishlists.loading')}</Typography>
          </Stack>
        ) : wishlistsQuery.data.length === 0 ? (
          <Box className="products-message" data-testid="wishlists-empty-state">
            <Typography component="h2">{t('wishlists.emptyTitle')}</Typography>
            <Typography color="text.secondary">{t('wishlists.emptyDescription')}</Typography>
          </Box>
        ) : (
          <Grid container spacing={{ xs: 2, md: 2.5 }} data-testid="wishlists-grid">
            {wishlistsQuery.data.map(wishlist => (
              <Grid key={wishlist.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <Card
                  variant="outlined"
                  sx={{ height: '100%' }}
                  data-testid={`wishlist-${wishlist.id}`}
                >
                  <CardActionArea
                    component={RouterLink}
                    to={`/lists/${encodeURIComponent(wishlist.id)}/products`}
                    sx={{ height: '100%' }}
                  >
                    <CardContent sx={{ p: 3 }}>
                      <Typography component="h2" variant="h5" sx={{ mb: 2, fontWeight: 700 }}>
                        {wishlist.name}
                      </Typography>
                      <Stack spacing={1} color="text.secondary">
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <Inventory2OutlinedIcon fontSize="small" />
                          <Typography variant="body2">
                            {t('wishlists.itemCount', { count: wishlist.itemCount })}
                          </Typography>
                        </Stack>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <CalendarTodayOutlinedIcon fontSize="small" />
                          <Typography variant="body2">
                            {t('wishlists.updatedAt', {
                              date: new Intl.DateTimeFormat(language, {
                                dateStyle: 'medium'
                              }).format(new Date(wishlist.updatedAt))
                            })}
                          </Typography>
                        </Stack>
                      </Stack>
                    </CardContent>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Container>
    </Box>
  );
}
