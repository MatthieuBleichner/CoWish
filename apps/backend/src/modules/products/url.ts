import { UnsupportedProductUrlError } from './errors.js';

const selectionParameters = new Set(['size', 'variant']);

const amazonHosts = /^(?:www\.)?amazon\.(?:com(?:\.[a-z]{2})?|co\.[a-z]{2}|[a-z]{2,3})$/i;
const amazonProductPath = /\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:[/?]|$)/i;

export interface AmazonProductIdentity {
  asin: string;
  host: string;
}

export const identifyAmazonProductUrl = (input: string): AmazonProductIdentity | undefined => {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return undefined;
  }

  if (url.protocol !== 'https:' || !amazonHosts.test(url.hostname)) return undefined;
  const asin = amazonProductPath.exec(url.pathname)?.[1];
  if (!asin) return undefined;
  return { asin: asin.toUpperCase(), host: url.hostname.toLowerCase() };
};

export const normalizeProductUrl = (input: string): string => {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new UnsupportedProductUrlError('A valid product URL is required');
  }

  if (url.protocol !== 'https:') {
    throw new UnsupportedProductUrlError('Only HTTPS product URLs are supported');
  }

  const normalized = new URL(`${url.origin}${url.pathname}`);
  for (const [key, value] of url.searchParams) {
    if (selectionParameters.has(key)) normalized.searchParams.set(key, value);
  }
  normalized.searchParams.sort();
  return normalized.toString();
};
