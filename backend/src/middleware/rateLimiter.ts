import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { env } from '../config/env';

// General API Rate Limiter
export const generalLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS_PER_IP,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests from this IP. Please try again after 15 minutes.'
    }
  }
});

// Cost Control Limiter specifically for /api/parse
export const parseRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: env.RATE_LIMIT_PARSE_MAX_PER_MINUTE,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    // Rate limit per shop if authenticated, else per IP
    const shopId = (req as any).shopId;
    return shopId ? `shop_${shopId}` : (req.ip || 'unknown');
  },
  message: {
    success: false,
    error: {
      code: 'PARSE_RATE_EXCEEDED',
      message: 'Rate limit exceeded for voice parsing. Please wait a minute or use typing.'
    }
  }
});
