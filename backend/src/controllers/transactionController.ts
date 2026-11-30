import { Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { AuthenticatedRequest } from '../middleware/auth';
import { transactionCreateSchema } from '../validation/schemas';
import { memoryStore } from '../db/prisma';

export async function createTransaction(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const shopId = req.shopId || memoryStore.shop.id;

    // 1. Enforce Idempotency Key
    const idempotencyKey = (req.headers['idempotency-key'] as string) || req.body.idempotencyKey;
    if (!idempotencyKey) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_IDEMPOTENCY_KEY',
          message: 'Financial transactions strictly require an Idempotency-Key header or property.'
        }
      });
    }

    // Deduplication check
    const existingTx = memoryStore.transactions.find(
      t => t.shopId === shopId && t.idempotencyKey === idempotencyKey
    );
    if (existingTx) {
      return res.status(200).json({
        success: true,
        deduplicated: true,
        transaction: {
          ...existingTx,
          amountPaise: Number(existingTx.amountPaise),
          amountRupees: Number(existingTx.amountPaise) / 100,
          newBalancePaise: Number(existingTx.newBalancePaise),
          newBalanceRupees: Number(existingTx.newBalancePaise) / 100
        }
      });
    }

    // 2. Validate Body via Zod (strictly checks confirmed === true)
    const data = transactionCreateSchema.parse(req.body);

    // 3. Compute amount in integer paise
    const amountPaise = data.amountPaise ?? (data.amount ? Math.round(data.amount * 100) : 0);

    // 4. Resolve customer
    let cust = memoryStore.customers.find(
      c => c.shopId === shopId && !c.isDeleted &&
      (c.name.toLowerCase() === data.customerName.toLowerCase() ||
       c.aliases.some(a => a.toLowerCase() === data.customerName.toLowerCase()))
    );

    if (!cust) {
      // Auto-create customer if does not exist
      cust = {
        id: `cust-${Date.now()}`,
        shopId,
        name: data.customerName,
        phone: null,
        balancePaise: BigInt(0),
        aliases: [],
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      memoryStore.customers.push(cust);
    }

    const prevBalance = cust.balancePaise;
    let newBalance = prevBalance;

    if (data.type === 'credit') {
      newBalance = prevBalance + BigInt(amountPaise);
    } else if (data.type === 'payment') {
      const nextVal = prevBalance - BigInt(amountPaise);
      newBalance = nextVal > BigInt(0) ? nextVal : BigInt(0);
    } else if (data.type === 'clear') {
      newBalance = BigInt(0);
    }

    cust.balancePaise = newBalance;
    cust.updatedAt = new Date();

    const txRecord = {
      id: uuidv4(),
      shopId,
      customerId: cust.id,
      customerName: cust.name,
      type: data.type,
      amountPaise: BigInt(amountPaise),
      previousBalancePaise: prevBalance,
      newBalancePaise: newBalance,
      source: data.source,
      rawTranscript: data.rawTranscript || null,
      confirmed: true,
      idempotencyKey,
      createdAt: new Date()
    };

    memoryStore.transactions.push(txRecord);
    memoryStore.idempotencyKeys.add(idempotencyKey);

    return res.status(201).json({
      success: true,
      transaction: {
        id: txRecord.id,
        customerId: cust.id,
        customerName: cust.name,
        type: txRecord.type,
        amountPaise: Number(txRecord.amountPaise),
        amountRupees: Number(txRecord.amountPaise) / 100,
        previousBalancePaise: Number(prevBalance),
        newBalancePaise: Number(newBalance),
        newBalanceRupees: Number(newBalance) / 100,
        createdAt: txRecord.createdAt
      }
    });
  } catch (err) {
    next(err);
  }
}
