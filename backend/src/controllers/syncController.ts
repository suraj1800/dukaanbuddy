import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { AuthenticatedRequest } from '../middleware/auth';
import { syncBatchSchema } from '../validation/schemas';
import { memoryStore } from '../db/prisma';

export async function syncOfflineData(req: AuthenticatedRequest, res: Response) {
  const shopId = req.shopId || memoryStore.shop.id;
  const { lastSyncTimestamp, actions } = syncBatchSchema.parse(req.body);

  const processedKeys: string[] = [];

  for (const action of actions) {
    const { idempotencyKey, type, payload } = action;

    // Deduplication check
    if (memoryStore.idempotencyKeys.has(idempotencyKey)) {
      processedKeys.push(idempotencyKey);
      continue;
    }

    try {
      if (type === 'ADD_TRANSACTION') {
        const { customerName, type: txType, amount, amountPaise, confirmed, source, rawTranscript } = payload;
        if (confirmed) {
          const paise = amountPaise ?? (amount ? Math.round(amount * 100) : 0);
          let cust = memoryStore.customers.find(
            c => c.shopId === shopId && !c.isDeleted &&
            c.name.toLowerCase() === (customerName || '').toLowerCase()
          );

          if (!cust) {
            cust = {
              id: `cust-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
              shopId,
              name: customerName,
              phone: null,
              balancePaise: BigInt(0),
              aliases: [],
              isDeleted: false,
              createdAt: new Date(),
              updatedAt: new Date()
            };
            memoryStore.customers.push(cust);
          }

          const prevBal = cust.balancePaise;
          let newBal = prevBal;
          if (txType === 'credit') newBal += BigInt(paise);
          else if (txType === 'payment') {
            const next = prevBal - BigInt(paise);
            newBal = next > BigInt(0) ? next : BigInt(0);
          } else if (txType === 'clear') newBal = BigInt(0);

          cust.balancePaise = newBal;
          cust.updatedAt = new Date();

          memoryStore.transactions.push({
            id: uuidv4(),
            shopId,
            customerId: cust.id,
            customerName: cust.name,
            type: txType,
            amountPaise: BigInt(paise),
            previousBalancePaise: prevBal,
            newBalancePaise: newBal,
            source: source || 'sync',
            rawTranscript: rawTranscript || null,
            confirmed: true,
            idempotencyKey,
            createdAt: new Date(action.timestamp || Date.now())
          });
        }
      } else if (type === 'ADD_PURCHASE_ITEM') {
        const itemName = payload.item || payload.itemName;
        if (itemName) {
          memoryStore.purchaseItems.push({
            id: uuidv4(),
            shopId,
            itemName,
            checked: false,
            createdAt: new Date()
          });
        }
      }

      memoryStore.idempotencyKeys.add(idempotencyKey);
      processedKeys.push(idempotencyKey);
    } catch (e) {
      console.error(`[Sync] Error executing action ${idempotencyKey}:`, e);
    }
  }

  const activeCustomers = memoryStore.customers.filter(c => c.shopId === shopId && !c.isDeleted);
  const purchaseItems = memoryStore.purchaseItems.filter(p => p.shopId === shopId);

  return res.json({
    success: true,
    processedKeys,
    serverTimestamp: Date.now(),
    customers: activeCustomers.map(c => ({
      id: c.id,
      name: c.name,
      balancePaise: Number(c.balancePaise),
      balanceRupees: Number(c.balancePaise) / 100,
      aliases: c.aliases
    })),
    purchaseItems: purchaseItems.map(p => ({
      id: p.id,
      name: p.itemName,
      checked: p.checked
    }))
  });
}
