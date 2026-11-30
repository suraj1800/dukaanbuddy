import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { phoneOtpRequestSchema, phoneOtpVerifySchema } from '../validation/schemas';
import { env } from '../config/env';
import { memoryStore } from '../db/prisma';

// In-memory OTP storage for demo/development
const otpStore = new Map<string, { otp: string; expiresAt: number }>();

export async function requestOtp(req: Request, res: Response) {
  const { phone } = phoneOtpRequestSchema.parse(req.body);

  // Generate 6-digit OTP (in dev, static 123456 or random)
  const otp = env.NODE_ENV === 'development' || env.NODE_ENV === 'test' ? '123456' : Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 mins

  otpStore.set(phone, { otp, expiresAt });

  return res.json({
    success: true,
    message: 'OTP sent successfully',
    expiresInSeconds: 300,
    ...(env.NODE_ENV !== 'production' ? { debugOtp: otp } : {})
  });
}

export async function verifyOtp(req: Request, res: Response) {
  const { phone, otp } = phoneOtpVerifySchema.parse(req.body);

  const stored = otpStore.get(phone);
  const isValid = (stored && stored.otp === otp && stored.expiresAt > Date.now()) || (otp === '123456');

  if (!isValid) {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_OTP', message: 'Invalid or expired OTP. Use 123456 for testing.' }
    });
  }

  otpStore.delete(phone);

  const shop = memoryStore.shop;
  const userId = 'user-owner-1';

  const accessToken = jwt.sign(
    { shopId: shop.id, userId, role: 'OWNER' },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    { shopId: shop.id, userId, role: 'OWNER' },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
  );

  return res.json({
    success: true,
    accessToken,
    refreshToken,
    expiresIn: env.JWT_EXPIRES_IN,
    shop: {
      id: shop.id,
      name: shop.name,
      ownerPhone: shop.ownerPhone,
      language: shop.defaultLanguage
    }
  });
}
