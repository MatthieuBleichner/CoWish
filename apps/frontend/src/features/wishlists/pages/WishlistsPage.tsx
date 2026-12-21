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
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router-dom';
import { wishlistsQueryOptions } from '../api/wishlists.api';

const ArrowIcon = () => (
  <Box
    component="svg"
    aria-hidden="true"
    viewBox="0 0 24 24"
    sx={{ width: 18, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8 }}
  >
    <path d="M19 12H5m6 6-6-6 6-6" />
  </Box>
);

export function WishlistsPage() {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage === 'fr' ? 'fr' : 'en';
  const wishlistsQuery = useQuery(wishlistsQueryOptions());
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [isTitleVisible, setIsTitleVisible] = useState(true);

  useEffect(() => {
    const title = titleRef.current;
    if (!title) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsTitleVisible(entry?.isIntersecting ?? true),
      { rootMargin: '-76px 0px 0px 0px', threshold: 0.1 }
    );
    observer.observe(title);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('wishlists.metadataTitle');
  }, [language, t]);

  return (
    <Box component="main" data-testid="wishlists-page">
      <Box
        component="header"
        data-testid="wishlists-sticky-header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: theme => theme.zIndex.appBar,
          borderBottom: isTitleVisible ? 'none' : 1,
          borderColor: 'rgba(222, 215, 205, 0.72)',
          bgcolor: 'rgba(251, 248, 241, 0.88)',
          backdropFilter: 'blur(14px)'
        }}
      >
        <Container
          maxWidth="lg"
          sx={{
            minHeight: 76,
            display: 'grid',
            gridTemplateColumns: { xs: 'auto 1fr auto', sm: '1fr auto 1fr' },
            alignItems: 'center',
            gap: 2
          }}
        >
          <Button
            component={RouterLink}
            to="/"
            color="secondary"
            startIcon={<ArrowIcon />}
            sx={{
              justifySelf: 'start',
              minHeight: { xs: 40, sm: 36 },
              minWidth: { xs: 40, sm: 0 },
              px: { xs: 1, sm: 1.5 },
              bgcolor: 'rgba(40, 35, 32, 0.06)',
              '&:hover': { bgcolor: 'rgba(40, 35, 32, 0.11)' },
              '& .MuiButton-startIcon': { ml: 0, mr: { xs: 0, sm: 0.75 } }
            }}
          >
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
              {t('wishlists.backHome')}
            </Box>
          </Button>
          <Typography
            component="span"
            aria-hidden={isTitleVisible}
            sx={{
              justifySelf: { xs: 'start', sm: 'center' },
              textAlign: { xs: 'left', sm: 'center' },
              fontWeight: 700,
              opacity: isTitleVisible ? 0 : 1,
              visibility: isTitleVisible ? 'hidden' : 'visible',
              transition: 'opacity 180ms ease, visibility 180ms ease'
            }}
          >
            {t('wishlists.title')}
          </Typography>
          <Typography
            variant="h6"
            sx={{ justifySelf: 'end', fontWeight: 700, letterSpacing: '-0.04em' }}
          >
            CoWish
          </Typography>
        </Container>
      </Box>

      <Container
        component="section"
        maxWidth="lg"
        sx={{ minHeight: 'calc(100vh - 76px)', py: { xs: 4, md: 6 } }}
      >
        <Box className="products-heading" sx={{ mb: 5 }}>
          <Typography ref={titleRef} component="h1">
            {t('wishlists.title')}
          </Typography>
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
