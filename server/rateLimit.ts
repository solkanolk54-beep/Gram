import type { NextFunction, Request, Response } from 'express';

interface Bucket {
  timestamps: number[];
}

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
}) {
  const buckets = new Map<string, Bucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${options.keyPrefix}:${clientIp}`;
    const existing = buckets.get(key) ?? { timestamps: [] };
    const cutoff = now - options.windowMs;
    const recent = existing.timestamps.filter((ts) => ts > cutoff);

    if (recent.length >= options.maxRequests) {
      res.status(429).json({
        error: 'Too many requests submitted in a short window. Please wait a moment and try again.',
        code: 'RATE_LIMITED',
      });
      return;
    }

    recent.push(now);
    buckets.set(key, { timestamps: recent });
    next();
  };
}

export function sendError(
  res: Response,
  status: number,
  code: string,
  error: string,
  details?: Record<string, string>,
): void {
  res.status(status).json({
    error,
    code,
    ...(details ? { details } : {}),
  });
}
