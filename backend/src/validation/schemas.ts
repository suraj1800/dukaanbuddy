import { z } from 'zod';

export const phoneOtpRequestSchema = z.object({
  phone: z.string().regex(/^\+?[1-9]\d{9,14}$/, 'Invalid phone number format. Must include country code, e.g. +919876543210')
});

export const phoneOtpVerifySchema = z.object({
  phone: z.string(),
  otp: z.string().length(6, 'OTP must be exactly 6 digits')
});

export const customerCreateSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  phone: z.string().optional(),
  aliases: z.array(z.string()).default([])
});

export const customerUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  phone: z.string().optional(),
  aliases: z.array(z.string()).optional()
});

export const transactionCreateSchema = z.object({
  customerName: z.string().min(1, 'Customer name is required'),
  type: z.enum(['credit', 'payment', 'clear']),
  amount: z.number().nonnegative().optional(),
  amountPaise: z.number().int().nonnegative().max(10000000, 'Max transaction limit is ₹1,00,000 (10,000,000 paise)').optional(),
  // CRITICAL SAFETY RULE: Money actions are NEVER saved without confirmed=true
  confirmed: z.literal(true, {
    errorMap: () => ({ message: 'Financial actions strictly require confirmed=true' })
  }),
  source: z.enum(['voice', 'typed', 'sync']).default('voice'),
  rawTranscript: z.string().max(1000).optional()
}).refine(data => {
  if (data.type !== 'clear') {
    const amt = data.amountPaise ?? (data.amount ? Math.round(data.amount * 100) : 0);
    return amt > 0;
  }
  return true;
}, {
  message: 'Amount must be greater than zero for credit and payment transactions'
});

export const parseUtteranceSchema = z.object({
  transcript: z.string().min(1, 'Transcript is required').max(1000),
  language: z.enum(['en', 'ta', 'hi']).default('en'),
  customers: z.array(z.string()).default([])
});

export const purchaseItemsAddSchema = z.object({
  items: z.array(z.string().min(1)).min(1, 'At least one item is required')
});

export const syncActionSchema = z.object({
  idempotencyKey: z.string().uuid(),
  type: z.enum(['ADD_TRANSACTION', 'ADD_CUSTOMER', 'CLEAR_CUSTOMER', 'DELETE_CUSTOMER', 'ADD_PURCHASE_ITEM', 'REMOVE_PURCHASE_ITEM']),
  payload: z.record(z.any()),
  timestamp: z.number()
});

export const syncBatchSchema = z.object({
  lastSyncTimestamp: z.number().nonnegative(),
  actions: z.array(syncActionSchema).default([])
});
