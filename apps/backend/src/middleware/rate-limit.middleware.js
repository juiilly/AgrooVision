import { ApiError } from '../utils/api-error.js';

const buckets = new Map();

export const rateLimit = ({ windowMs, max, keyPrefix }) => (req, res, next) => {
  const key = `${keyPrefix}:${req.ip}`;
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return next();
  }

  bucket.count += 1;
  if (bucket.count > max) {
    return next(new ApiError(429, 'Too many requests, please try again shortly'));
  }

  return next();
};
