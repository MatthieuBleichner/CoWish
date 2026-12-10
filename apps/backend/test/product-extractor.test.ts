import assert from 'node:assert/strict';
import { test } from 'node:test';

import { extractProductFromHtml } from '../src/modules/products/product-extractor.js';

test('extracts the Ruggable variant selected by size', () => {
  const html = `
    <meta property="og:title" content="Farrow rug">
    <script type="application/ld+json">
      [{"@type":"ProductGroup","hasVariant":[
        {"@type":"Product","name":"Farrow 150x215","size":"150x215","image":"https://img/small.jpg","offers":{"price":"349.30","priceCurrency":"EUR","availability":"https://schema.org/InStock"}},
        {"@type":"Product","name":"Farrow 185x275","size":"185x275","image":"https://img/large.jpg","offers":[{"price":"496.30","priceCurrency":"EUR","availability":"http://schema.org/OutOfStock"}]}
      ]}]
    </script>`;

  assert.deepEqual(
    extractProductFromHtml(
      html,
      'https://ruggable.eu/fr/products/farrow-ivory-brown-easy-care-wool-rug?size=185x275'
    ),
    {
      name: 'Farrow 185x275',
      imageUrl: 'https://img/large.jpg',
      price: 496.3,
      currency: 'EUR',
      availability: 'out_of_stock'
    }
  );
});

test('extracts the selected Teppana variant and upgrades its image URL', () => {
  const html = `
    <meta property="og:title" content="Tapis Tilda Rouge Bordeaux">
    <meta property="og:image" content="http://teppana.fr/tilda.jpg">
    <script type="application/ld+json">
      {"@type":"Product","name":"Tapis Tilda Rouge Bordeaux","image":"//teppana.fr/tilda-variant.jpg","offers":{"price":"284.25","priceCurrency":"EUR"}}
    </script>`;

  assert.deepEqual(
    extractProductFromHtml(
      html,
      'https://teppana.fr/products/tapis-tilda-rouge-bordeaux?variant=56656117465468'
    ),
    {
      name: 'Tapis Tilda Rouge Bordeaux',
      imageUrl: 'https://teppana.fr/tilda-variant.jpg',
      price: 284.25,
      currency: 'EUR',
      availability: 'unknown'
    }
  );
});

test('falls back to Open Graph product metadata', () => {
  const html = `
    <meta content="Fallback rug &amp; runner" property="og:title">
    <meta content="69,00" property="og:price:amount">
    <meta content="EUR" property="og:price:currency">
    <meta content="https://teppana.fr/fallback.jpg" property="og:image:secure_url">`;

  assert.deepEqual(extractProductFromHtml(html, 'https://teppana.fr/products/rug'), {
    name: 'Fallback rug & runner',
    imageUrl: 'https://teppana.fr/fallback.jpg',
    price: 69,
    currency: 'EUR',
    availability: 'unknown'
  });
});

test('normalizes currency symbols from structured product metadata', () => {
  const html = `
    <meta property="og:title" content="Rug">
    <meta property="og:price:amount" content="69,00">
    <meta property="og:price:currency" content="€">
    <meta property="og:image" content="https://teppana.fr/rug.jpg">`;

  assert.equal(extractProductFromHtml(html, 'https://teppana.fr/products/rug').currency, 'EUR');
});

test('extracts Amazon product HTML using its ASIN URL and page-specific markup', () => {
  const html = `
    <span id="productTitle"> Brio World &amp; Voyageurs </span>
    <img id="landingImage" data-old-hires="https://m.media-amazon.com/images/I/train.jpg">
    <div class="a-price priceToPay"><span class="a-offscreen">75,99 €</span></div>`;

  assert.deepEqual(extractProductFromHtml(html, 'https://www.amazon.fr/BRIO-World/dp/B003AVMUU4'), {
    name: 'Brio World & Voyageurs',
    imageUrl: 'https://m.media-amazon.com/images/I/train.jpg',
    price: 75.99,
    currency: 'EUR',
    availability: 'unknown'
  });
});

test('accepts an Amazon product preview without a price', () => {
  const html = `
    <meta property="og:title" content="Brio World train set">
    <meta property="og:image" content="https://m.media-amazon.com/images/I/train-preview.jpg">`;

  assert.deepEqual(extractProductFromHtml(html, 'https://www.amazon.fr/dp/B003AVMUU4'), {
    name: 'Brio World train set',
    imageUrl: 'https://m.media-amazon.com/images/I/train-preview.jpg',
    price: null,
    currency: null,
    availability: 'unknown'
  });
});
