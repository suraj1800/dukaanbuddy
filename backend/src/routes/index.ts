import { Router } from 'express';
import { requestOtp, verifyOtp } from '../controllers/authController';
import {
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerBalance
} from '../controllers/customerController';
import { createTransaction } from '../controllers/transactionController';
import {
  getPurchaseList,
  addPurchaseItems,
  removePurchaseItem
} from '../controllers/purchaseController';
import { getDailySummary } from '../controllers/summaryController';
import { parseTranscript } from '../controllers/parseController';
import { syncOfflineData } from '../controllers/syncController';
import { requireAuth } from '../middleware/auth';
import { parseRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'dukaanbuddy-backend',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// Authentication
router.post('/auth/otp/request', requestOtp);
router.post('/auth/otp/verify', verifyOtp);

// Voice NLU Parsing Proxy
router.post('/parse', parseRateLimiter, parseTranscript);

// Customer Management
router.get('/customers', requireAuth, getCustomers);
router.post('/customers', requireAuth, createCustomer);
router.patch('/customers/:id?', requireAuth, updateCustomer);
router.delete('/customers/:id?', requireAuth, deleteCustomer);
router.get('/customers/:id/balance', requireAuth, getCustomerBalance);

// Transactions (Ledger credits/payments) - Strictly requires confirmed=true
router.post('/transactions', requireAuth, createTransaction);

// Purchase List (Wholesale grocery reorder)
router.get('/purchase-list', requireAuth, getPurchaseList);
router.post('/purchase-list', requireAuth, addPurchaseItems);
router.delete('/purchase-list', requireAuth, removePurchaseItem);

// Daily Ledger Closing Summary
router.get('/summary/daily', requireAuth, getDailySummary);

// Offline Bulk Synchronization
router.post('/sync', requireAuth, syncOfflineData);

export default router;
