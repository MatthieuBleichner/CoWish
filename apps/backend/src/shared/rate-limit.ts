import type { NextFunction, Request, Response } from 'express';

interface RateLimitOptions {
  windowMs: number;
  max: number;
  key?: (request: Request) => string;
}

interface Bucket {
  count: number;
  resetAt: number;
}

export const createRateLimiter = ({
  windowMs,
  max,
  key = request => request.ip ?? 'unknown'
}: RateLimitOptions) => {
  const buckets = new Map<string, Bucket>();

  return (request: Request, response: Response, next: NextFunction): void => {
    const now = Date.now();
    const bucketKey = key(request);
    const current = buckets.get(bucketKey);
    const bucket =
      current && current.resetAt > now ? current : { count: 0, resetAt: now + windowMs };
    bucket.count += 1;
    buckets.set(bucketKey, bucket);

    if (bucket.count > max) {
      response.setHeader('Retry-After', Math.ceil((bucket.resetAt - now) / 1000));
      response.status(429).json({ error: 'Too many requests' });
      return;
    }
    next();
  };
};
