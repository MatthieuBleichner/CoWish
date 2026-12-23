import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import {
  commentOnProduct,
  importProduct,
  productsQueryOptions,
  refreshProducts,
  voteOnProduct
} from '../api/products.api';
import type { Product, ProductVoteValue } from '@cowish/shared';
import { ProductCollection } from '../components/ProductCollection';
import {
  createAnonymousSession,
  ensureAuthenticatedSession,
  getStoredUserId,
  updateAnonymousFirstName
} from '../../auth/auth.api';
import { wishlistsQueryOptions } from '../../wishlists/api/wishlists.api';
import { ApiError } from '../../../api/client';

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

const RefreshIcon = () => (
  <Box
    component="svg"
    aria-hidden="true"
    viewBox="0 0 24 24"
    sx={{ width: 18, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8 }}
  >
    <path d="M20 6v5h-5M4 18v-5h5M6.1 9a7 7 0 0 1 11.4-2.4L20 9M4 15l2.5 2.4A7 7 0 0 0 17.9 15" />
  </Box>
);

export function ProductsPage() {
  const { wishlistId } = useParams<{ wishlistId: string }>();
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage === 'fr' ? 'fr' : 'en';
  const queryClient = useQueryClient();
  const wishlistsQuery = useQuery(wishlistsQueryOptions());
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [isTitleVisible, setIsTitleVisible] = useState(true);
  const [productUrl, setProductUrl] = useState('');
  const [author, setAuthor] = useState(getStoredUserId);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [authFirstName, setAuthFirstName] = useState('');
  const [authError, setAuthError] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => Promise<void>) | null>(null);
  const [importErrorType, setImportErrorType] = useState<'blocked' | 'invalid' | 'generic' | null>(
    null
  );
  const productsQuery = useQuery({
    ...productsQueryOptions(wishlistId ?? ''),
    enabled: Boolean(wishlistId)
  });
  const importMutation = useMutation({
    mutationFn: (url: string) => importProduct(wishlistId ?? '', url),
    onSuccess: async () => {
      setProductUrl('');
      await queryClient.invalidateQueries({ queryKey: ['products', wishlistId] });
    },
    onError: error => {
      setImportErrorType(
        error instanceof ApiError && error.status === 400
          ? 'invalid'
          : error instanceof ApiError && error.status === 422
            ? 'blocked'
            : 'generic'
      );
    }
  });
  const refreshMutation = useMutation({
    mutationFn: () => refreshProducts(wishlistId ?? ''),
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ['products', wishlistId] });
    }
  });
  const voteMutation = useMutation({
    mutationFn: ({ productId, value }: { productId: string; value: ProductVoteValue }) =>
      voteOnProduct(wishlistId ?? '', productId, value),
    onMutate: ({ productId, value }) => {
      const userId = getStoredUserId();
      const previous = queryClient.getQueryData<Product[]>(['products', wishlistId]);
      if (!userId || !previous) return { previous };

      queryClient.setQueryData<Product[]>(['products', wishlistId], products =>
        products?.map(product => {
          if (product.id !== productId) return product;
          const existing = product.votes.find(vote => vote.author === userId);
          const votes = product.votes.filter(vote => vote.author !== userId);
          if (existing?.value !== value) {
            votes.push({
              id: existing?.id ?? `pending-${userId}`,
              author: userId,
              value,
              createdAt: new Date().toISOString()
            });
          }
          return { ...product, votes };
        })
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['products', wishlistId], context.previous);
      }
    },
    onSuccess: product => {
      setAuthor(getStoredUserId());
      queryClient.setQueryData(['products', wishlistId], (products: typeof productsQuery.data) =>
        products?.map(item => (item.id === product.id ? product : item))
      );
    }
  });
  const commentMutation = useMutation({
    mutationFn: ({ productId, message }: { productId: string; message: string }) =>
      commentOnProduct(wishlistId ?? '', productId, message),
    onSuccess: product => {
      setAuthor(getStoredUserId());
      queryClient.setQueryData(['products', wishlistId], (products: typeof productsQuery.data) =>
        products?.map(item => (item.id === product.id ? product : item))
      );
    }
  });

  const runAuthenticatedAction = async (action: () => Promise<void>) => {
    try {
      const session = await ensureAuthenticatedSession();
      if (session.user.isAnonymous && !session.user.firstName) {
        setPendingAction(() => action);
        setAuthError(false);
        setAuthDialogOpen(true);
        return;
      }
      await action();
    } catch (error) {
      if (error instanceof Error && error.message === 'AUTHENTICATION_REQUIRED') {
        setPendingAction(() => action);
        setAuthError(false);
        setAuthDialogOpen(true);
        return;
      }
      throw error;
    }
  };

  const handleAnonymousAuthentication = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const firstName = authFirstName.trim();
    if (!firstName) {
      setAuthError(true);
      return;
    }

    setIsAuthenticating(true);
    setAuthError(false);
    try {
      const existingSession = await ensureAuthenticatedSession().catch(() => undefined);
      const session = existingSession
        ? await updateAnonymousFirstName(firstName)
        : await createAnonymousSession(firstName);
      setAuthor(session.user.id);
      setAuthDialogOpen(false);
      const action = pendingAction;
      setPendingAction(null);
      if (action) await action();
    } catch {
      setAuthError(true);
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleCloseAuthDialog = () => {
    if (isAuthenticating) return;
    setAuthDialogOpen(false);
    setPendingAction(null);
    setAuthError(false);
  };

  const lastRefresh = productsQuery.data?.reduce<string | undefined>(
    (latest, product) =>
      latest === undefined || Date.parse(product.lastCheckedAt) > Date.parse(latest)
        ? product.lastCheckedAt
        : latest,
    undefined
  );
  const lastRefreshDateTime = lastRefresh
    ? new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(lastRefresh)
      )
    : undefined;
  const wishlistName = wishlistsQuery.data?.find(wishlist => wishlist.id === wishlistId)?.name;

  useEffect(() => {
    const title = titleRef.current;
    if (!title) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsTitleVisible(entry?.isIntersecting ?? true),
      { rootMargin: '-76px 0px 0px 0px', threshold: 0.1 }
    );
    observer.observe(title);

    return () => observer.disconnect();
  }, [wishlistName]);

  const handleImport = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const url = productUrl.trim();
    if (url !== '') importMutation.mutate(url);
  };

  const handleCloseImportError = () => {
    setImportErrorType(null);
    importMutation.reset();
  };

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('products.metadataTitle');
  }, [language, t]);

  return (
    <Box component="main" data-testid="products-page">
      <Box
        component="header"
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
            component={Link}
            to="/lists"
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
              {t('products.backLists')}
            </Box>
          </Button>
          {wishlistName ? (
            <Typography
              component="span"
              aria-hidden={isTitleVisible}
              sx={{
                maxWidth: { xs: 150, sm: 300 },
                overflow: 'hidden',
                justifySelf: { xs: 'start', sm: 'center' },
                textAlign: { xs: 'left', sm: 'center' },
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                fontWeight: 700,
                opacity: isTitleVisible ? 0 : 1,
                visibility: isTitleVisible ? 'hidden' : 'visible',
                transition: 'opacity 180ms ease, visibility 180ms ease'
              }}
            >
              {wishlistName}
            </Typography>
          ) : (
            <Box />
          )}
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
        <Box sx={{ maxWidth: 860, mb: { xs: 3.5, md: 4.5 } }}>
          <Typography
            ref={titleRef}
            component="h1"
            sx={{
              maxWidth: 860,
              fontSize: 'clamp(2.75rem, 6vw, 5rem)',
              fontWeight: 700,
              lineHeight: 1,
              letterSpacing: '-0.06em'
            }}
          >
            {wishlistName ?? t('products.title')}
          </Typography>
        </Box>

        <Paper
          component="form"
          data-testid="product-import-form"
          variant="outlined"
          onSubmit={handleImport}
          sx={{
            mb: { xs: 5, md: 6 },
            p: 0,
            border: 0,
            overflow: 'visible',
            bgcolor: 'transparent'
          }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
            <TextField
              type="url"
              name="productUrl"
              label={t('products.import.label')}
              placeholder={t('products.import.placeholder')}
              value={productUrl}
              onChange={event => {
                setProductUrl(event.target.value);
                if (importMutation.isError) importMutation.reset();
              }}
              required
              fullWidth
              disabled={importMutation.isPending}
              error={importMutation.isError}
              helperText={importMutation.isError ? t('products.import.error') : undefined}
            />
            <Button
              type="submit"
              variant="contained"
              size="large"
              aria-label={t('products.import.submit')}
              disabled={importMutation.isPending || productUrl.trim() === ''}
              sx={{
                minHeight: 56,
                minWidth: { xs: 56, sm: 150 },
                width: { xs: 56, sm: 'auto' },
                flexShrink: 0,
                px: { xs: 1.5, sm: 2.5 },
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                border: 0,
                '&:hover': {
                  bgcolor: 'primary.dark'
                },
                '&.Mui-disabled': {
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  opacity: 0.45
                }
              }}
            >
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                {importMutation.isPending
                  ? t('products.import.submitting')
                  : t('products.import.submit')}
              </Box>
              <Box
                component="span"
                aria-hidden="true"
                sx={{
                  display: { xs: 'inline', sm: 'none' },
                  color: 'inherit',
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  lineHeight: 1
                }}
              >
                {importMutation.isPending ? '…' : '+'}
              </Box>
            </Button>
          </Stack>
        </Paper>

        {!productsQuery.isPending && !productsQuery.isError ? (
          <Stack
            data-testid="products-refresh-controls"
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{
              mb: 2.5,
              alignItems: { xs: 'stretch', sm: 'center' },
              justifyContent: 'flex-end'
            }}
          >
            <Typography color="text.secondary" variant="body2" sx={{ mr: { sm: 'auto' } }}>
              {lastRefreshDateTime
                ? t('products.refresh.lastRefresh', { date: lastRefreshDateTime })
                : t('products.refresh.never')}
            </Typography>
            <Button
              data-testid="products-refresh-button"
              variant="outlined"
              startIcon={
                refreshMutation.isPending ? (
                  <CircularProgress color="inherit" size={18} />
                ) : (
                  <RefreshIcon />
                )
              }
              disabled={refreshMutation.isPending || productsQuery.data.length === 0}
              onClick={() => refreshMutation.mutate()}
            >
              {refreshMutation.isPending
                ? t('products.refresh.refreshing')
                : t('products.refresh.action')}
            </Button>
          </Stack>
        ) : null}

        {refreshMutation.isError ? (
          <Alert severity="warning" variant="outlined" sx={{ mb: 3, borderRadius: 3 }}>
            {t('products.refresh.error')}
          </Alert>
        ) : null}

        {productsQuery.isError ? (
          <Alert
            severity="error"
            variant="outlined"
            action={
              <Button color="inherit" onClick={() => void productsQuery.refetch()}>
                {t('products.retry')}
              </Button>
            }
            sx={{ borderRadius: 3, p: 2 }}
          >
            <AlertTitle>{t('products.errorTitle')}</AlertTitle>
            {t('products.errorDescription')}
          </Alert>
        ) : productsQuery.isPending ? (
          <Paper variant="outlined" sx={{ minHeight: 220, borderRadius: 3 }}>
            <Stack
              data-testid="products-loading"
              direction="row"
              spacing={2}
              sx={{ minHeight: 220, alignItems: 'center', justifyContent: 'center' }}
              aria-label={t('products.loading')}
            >
              <CircularProgress color="inherit" size={28} />
              <Typography color="text.secondary">{t('products.loading')}</Typography>
            </Stack>
          </Paper>
        ) : (
          <ProductCollection
            products={productsQuery.data}
            language={language}
            author={author ?? ''}
            onVote={(productId, value) =>
              runAuthenticatedAction(async () => {
                await voteMutation.mutateAsync({ productId, value });
              })
            }
            onComment={(productId, message) =>
              runAuthenticatedAction(async () => {
                await commentMutation.mutateAsync({ productId, message });
              })
            }
          />
        )}
      </Container>

      <Dialog open={authDialogOpen} onClose={handleCloseAuthDialog} fullWidth maxWidth="xs">
        <Box component="form" onSubmit={handleAnonymousAuthentication}>
          <DialogTitle>{t('products.auth.title')}</DialogTitle>
          <DialogContent sx={{ pt: 2 }}>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              {t('products.auth.description')}
            </Typography>
            <TextField
              autoFocus
              fullWidth
              sx={{ mt: 1 }}
              label={t('products.auth.firstName')}
              value={authFirstName}
              onChange={event => {
                setAuthFirstName(event.target.value);
                setAuthError(false);
              }}
              error={authError}
              helperText={authError ? t('products.auth.error') : undefined}
              slotProps={{ htmlInput: { maxLength: 80 } }}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={handleCloseAuthDialog} disabled={isAuthenticating}>
              {t('products.auth.cancel')}
            </Button>
            <Button type="submit" variant="contained" disabled={isAuthenticating}>
              {isAuthenticating ? t('products.auth.submitting') : t('products.auth.continue')}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog
        open={importErrorType !== null}
        onClose={handleCloseImportError}
        fullWidth
        maxWidth="xs"
        aria-labelledby="product-import-error-title"
      >
        <DialogTitle id="product-import-error-title">
          {importErrorType === 'blocked'
            ? t('products.import.blockedTitle')
            : importErrorType === 'invalid'
              ? t('products.import.invalidTitle')
              : t('products.import.genericTitle')}
        </DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            {importErrorType === 'blocked'
              ? t('products.import.blockedDescription')
              : importErrorType === 'invalid'
                ? t('products.import.invalidDescription')
                : t('products.import.genericDescription')}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleCloseImportError} variant="contained">
            {t('products.import.close')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
