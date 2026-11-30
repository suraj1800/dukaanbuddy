import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface AuthenticatedRequest extends Request {
  shopId?: string;
  userId?: string;
  userRole?: string;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  // For testing or development without explicit OTP
  if (!authHeader) {
    if (env.NODE_ENV === 'development' || env.NODE_ENV === 'test') {
      req.shopId = 'demo-shop-1';
      req.userId = 'demo-user-1';
      req.userRole = 'OWNER';
      return next();
    }
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Missing Authorization header' }
    });
  }

  const token = authHeader.replace(/^Bearer\s+/i, '');

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as {
      shopId: string;
      userId: string;
      role: string;
    };
    req.shopId = payload.shopId;
    req.userId = payload.userId;
    req.userRole = payload.role;
    next();
  } catch (err) {
    // If dev token
    if (token === 'demo-token' || env.NODE_ENV === 'development') {
      req.shopId = 'demo-shop-1';
      req.userId = 'demo-user-1';
      req.userRole = 'OWNER';
      return next();
    }
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Invalid or expired access token' }
    });
  }
}
