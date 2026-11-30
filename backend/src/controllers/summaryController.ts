import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { memoryStore } from '../db/prisma';

export async function getDailySummary(req: AuthenticatedRequest, res: Response) {
  const shopId = req.shopId || memoryStore.shop.id;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const todayTx = memoryStore.transactions.filter(
    t => t.shopId === shopId && t.createdAt.getTime() >= startOfDay.getTime()
  );

  const credits = todayTx.filter(t => t.type === 'credit');
  const payments = todayTx.filter(t => t.type === 'payment');

  const creditPaise = credits.reduce((sum, t) => sum + t.amountPaise, BigInt(0));
  const paymentPaise = payments.reduce((sum, t) => sum + t.amountPaise, BigInt(0));

  const activeCustomers = memoryStore.customers.filter(c => c.shopId === shopId && !c.isDeleted);
  const totalOutstandingPaise = activeCustomers.reduce((sum, c) => sum + c.balancePaise, BigInt(0));

  const purchaseItemsCount = memoryStore.purchaseItems.filter(p => p.shopId === shopId).length;

  return res.json({
    success: true,
    date: new Date().toISOString().split('T')[0],
    creditCount: credits.length,
    creditTotalPaise: Number(creditPaise),
    creditTotalRupees: Number(creditPaise) / 100,
    paymentCount: payments.length,
    paymentTotalPaise: Number(paymentPaise),
    paymentTotalRupees: Number(paymentPaise) / 100,
    netChangePaise: Number(creditPaise - paymentPaise),
    netChangeRupees: Number(creditPaise - paymentPaise) / 100,
    totalStoreOutstandingPaise: Number(totalOutstandingPaise),
    totalStoreOutstandingRupees: Number(totalOutstandingPaise) / 100,
    purchaseListCount: purchaseItemsCount
  });
}
