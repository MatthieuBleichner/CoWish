import assert from 'node:assert/strict';
import test from 'node:test';
import type { Product } from '@cowish/shared';
import type { WishlistSummary } from '@cowish/shared';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../src/App';
import { ProductCollection } from '../src/features/products/components/ProductCollection';
import { ProductTile } from '../src/features/products/components/ProductTile';
import i18n from '../src/i18n';
import { cowishTheme } from '../src/theme';
import { createQueryClient } from '../src/api/query-client';

const renderApp = (route = '/', products?: Product[], wishlist?: WishlistSummary) => {
  const queryClient = createQueryClient();
  if (products) {
    queryClient.setQueryData(['products'], products);
    queryClient.setQueryData(['products', 'wishlist-1'], products);
  }
  if (wishlist) queryClient.setQueryData(['wishlists'], [wishlist]);
  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
};

test('exposes the CoWish visual identity through the shared MUI theme', () => {
  assert.equal(cowishTheme.palette.primary.main, '#eb674e');
  assert.equal(cowishTheme.palette.background.default, '#fbf8f1');
  assert.equal(cowishTheme.typography.fontFamily, "'DM Sans', sans-serif");
});

test('renders the landing page and its three-step journey', async () => {
  await i18n.changeLanguage('en');
  const markup = renderApp();

  assert.match(markup, /data-testid="landing-page"/);
  assert.match(markup, /data-testid="landing-step-gather"/);
  assert.match(markup, /data-testid="landing-step-compare"/);
  assert.match(markup, /data-testid="landing-step-choose"/);
  assert.match(markup, /data-testid="create-wishlist-button"/);
  assert.match(markup, /data-testid="mobile-wishlists-button"/);
  assert.match(markup, /Create a list/);
  assert.doesNotMatch(markup, /Discover CoWish/);
});

test('provides navigation and an accessible language switcher', async () => {
  await i18n.changeLanguage('en');
  const markup = renderApp();

  assert.match(markup, /href="#how-it-works"/);
  assert.match(markup, /href="\/lists"/);
  assert.match(markup, /id="how-it-works"/);
  assert.match(markup, /data-testid="language-switcher"/);
  assert.match(markup, /aria-pressed="true"/);
});

test('renders the current user wishlist page at /lists', async () => {
  await i18n.changeLanguage('en');
  const markup = renderApp('/lists');

  assert.match(markup, /data-testid="wishlists-page"/);
  assert.match(markup, /data-testid="wishlists-sticky-header"/);
  assert.match(markup, /position:sticky/);
  assert.match(markup, /data-testid="wishlists-loading"/);
  assert.match(markup, /My lists/);
  assert.doesNotMatch(markup, /Your decisions in progress|Find every list you participate in/);
});

test('renders the product library for a selected wishlist', async () => {
  await i18n.changeLanguage('en');
  const markup = renderApp('/lists/wishlist-1/products', undefined, {
    id: 'wishlist-1',
    name: 'Summer accommodation',
    itemCount: 0,
    updatedAt: '2026-11-25T10:00:00Z'
  });

  assert.match(markup, /data-testid="products-page"/);
  assert.match(markup, /data-testid="product-import-form"/);
  assert.match(markup, /type="url"/);
  assert.match(markup, /Add product/);
  assert.match(markup, /Summer accommodation/);
  assert.doesNotMatch(
    markup,
    /Product library|Everything you’re considering|Browse every imported product/
  );
  assert.match(markup, /data-testid="products-loading"/);
  assert.match(markup, /href="\/lists"/);
});

test('displays useful product information without technical metadata', async () => {
  await i18n.changeLanguage('en');
  const product: Product = {
    id: 'product-1',
    name: 'Tilda rug',
    imageUrl: 'https://images.example/tilda.jpg',
    price: 269,
    currency: 'EUR',
    availability: 'out_of_stock',
    sourceUrl: 'https://shop.example/products/tilda',
    createdAt: '2026-11-24T10:00:00Z',
    lastCheckedAt: '2026-11-25T10:00:00Z',
    priceHistory: [
      { price: 284.25, currency: 'EUR', checkedAt: '2026-11-24T10:00:00Z' },
      { price: 269, currency: 'EUR', checkedAt: '2026-11-25T10:00:00Z' }
    ],
    votes: [{ id: 'vote-1', author: 'Alex', value: 'up', createdAt: '2026-11-25T11:00:00Z' }],
    comments: [
      {
        id: 'comment-1',
        authorId: 'user-alex',
        authorName: 'Alex',
        message: 'This one fits the room.',
        createdAt: '2026-11-25T11:05:00Z'
      }
    ]
  };
  const markup = renderToStaticMarkup(<ProductTile product={product} language="en" />);

  assert.match(markup, /data-testid="product-tile-product-1"/);
  assert.match(markup, /data-out-of-stock="true"/);
  assert.match(markup, /data-testid="product-name"/);
  assert.match(markup, /title="Tilda rug"/);
  assert.match(markup, /text-overflow:ellipsis/);
  assert.match(markup, /data-testid="product-availability"/);
  assert.doesNotMatch(markup, /Last checked/);
  assert.doesNotMatch(markup, /Product ID/);
  assert.doesNotMatch(markup, /Price history/);
  assert.match(markup, /data-testid="product-price-drop"/);
  assert.match(markup, /Price dropped/);
  assert.match(markup, /data-testid="product-image-link"/);
  assert.match(markup, /href="https:\/\/shop\.example\/products\/tilda"/);
  assert.match(markup, /target="_blank"/);
  assert.match(markup, /aria-label="View original product"/);
  assert.doesNotMatch(markup, /data-testid="product-source-link"/);
  assert.doesNotMatch(markup, />View original product</);
  assert.match(markup, /This one fits the room/);
  assert.match(markup, /data-testid="product-vote-up"/);
});

test('shows a compact comment count when a product has no comments', async () => {
  await i18n.changeLanguage('en');
  const product: Product = {
    id: 'commentless-product',
    name: 'Commentless rug',
    imageUrl: 'https://images.example/commentless.jpg',
    price: 149,
    currency: 'EUR',
    availability: 'in_stock',
    sourceUrl: 'https://shop.example/products/commentless',
    createdAt: '2026-11-24T10:00:00Z',
    lastCheckedAt: '2026-11-25T10:00:00Z',
    priceHistory: [],
    votes: [],
    comments: []
  };

  const markup = renderToStaticMarkup(<ProductTile product={product} language="en" />);

  assert.match(markup, /data-testid="product-comments-summary"/);
  assert.match(markup, />0</);
  assert.doesNotMatch(markup, /Add a comment/);
});

test('shows the latest refresh time and a refresh button', async () => {
  await i18n.changeLanguage('en');
  const product: Product = {
    id: 'product-1',
    name: 'Tilda rug',
    imageUrl: 'https://images.example/tilda.jpg',
    price: 269,
    currency: 'EUR',
    availability: 'in_stock',
    sourceUrl: 'https://shop.example/products/tilda',
    createdAt: '2026-11-24T10:00:00Z',
    lastCheckedAt: '2026-11-25T10:42:00Z',
    priceHistory: [],
    votes: [],
    comments: []
  };

  const markup = renderApp('/lists/wishlist-1/products', [product]);

  assert.match(markup, /data-testid="products-refresh-controls"/);
  assert.match(markup, /data-testid="products-refresh-button"/);
  assert.match(markup, /Last refreshed on .*2026/);
  assert.match(markup, /Refresh products/);
  assert.doesNotMatch(markup, /product-author-input/);
  assert.match(markup, /data-testid="product-vote-up"/);
  assert.doesNotMatch(markup, /data-testid="product-vote-up"[^>]*disabled/);
});

test('shows a clear fallback when an imported product has no price', async () => {
  await i18n.changeLanguage('en');
  const product: Product = {
    id: 'partial-product',
    name: 'Amazon preview',
    imageUrl: 'https://images.example/preview.jpg',
    price: null,
    currency: null,
    availability: 'unknown',
    sourceUrl: 'https://www.amazon.fr/dp/B003AVMUU4',
    createdAt: '2026-11-27T10:00:00Z',
    lastCheckedAt: '2026-11-27T10:00:00Z',
    priceHistory: [],
    votes: [],
    comments: []
  };

  const markup = renderToStaticMarkup(<ProductTile product={product} language="en" />);
  assert.match(markup, /Price unavailable/);
  assert.doesNotMatch(markup, /product-price-drop/);
});

test('shows a price-increase badge when the latest price is higher', async () => {
  await i18n.changeLanguage('en');
  const product: Product = {
    id: 'more-expensive-product',
    name: 'Rising price rug',
    imageUrl: 'https://images.example/rising-price.jpg',
    price: 180,
    currency: 'EUR',
    availability: 'in_stock',
    sourceUrl: 'https://shop.example/products/rising-price',
    createdAt: '2026-11-24T10:00:00Z',
    lastCheckedAt: '2026-11-25T10:00:00Z',
    priceHistory: [
      { price: 149, currency: 'EUR', checkedAt: '2026-11-24T10:00:00Z' },
      { price: 180, currency: 'EUR', checkedAt: '2026-11-25T10:00:00Z' }
    ],
    votes: [],
    comments: []
  };

  const markup = renderToStaticMarkup(<ProductTile product={product} language="en" />);

  assert.match(markup, /data-testid="product-price-increase"/);
  assert.match(markup, /Price increased/);
  assert.doesNotMatch(markup, /product-price-drop/);
});

test('shows a dedicated empty-products state', async () => {
  await i18n.changeLanguage('en');
  const markup = renderToStaticMarkup(<ProductCollection products={[]} language="en" />);
  assert.match(markup, /data-testid="products-empty-state"/);
});

test('uses the compact responsive grid for products', async () => {
  await i18n.changeLanguage('en');
  const product: Product = {
    id: 'product-1',
    name: 'Compact rug',
    imageUrl: 'https://images.example/compact.jpg',
    price: 149,
    currency: 'EUR',
    availability: 'in_stock',
    sourceUrl: 'https://shop.example/products/compact',
    createdAt: '2026-11-24T10:00:00Z',
    lastCheckedAt: '2026-11-25T10:00:00Z',
    priceHistory: [],
    votes: [],
    comments: []
  };

  const markup = renderToStaticMarkup(<ProductCollection products={[product]} language="en" />);

  assert.match(markup, /data-testid="products-grid"/);
  assert.match(markup, /MuiGrid-grid-sm-6/);
  assert.match(markup, /MuiGrid-grid-lg-4/);
});
