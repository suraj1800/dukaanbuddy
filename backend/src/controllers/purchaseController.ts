import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { AuthenticatedRequest } from '../middleware/auth';
import { purchaseItemsAddSchema } from '../validation/schemas';
import { memoryStore } from '../db/prisma';

export async function getPurchaseList(req: AuthenticatedRequest, res: Response) {
  const shopId = req.shopId || memoryStore.shop.id;

  const items = memoryStore.purchaseItems.filter(p => p.shopId === shopId);
  return res.json({
    success: true,
    items: items.map(i => ({
      id: i.id,
      name: i.itemName,
      checked: i.checked,
      createdAt: i.createdAt
    }))
  });
}

export async function addPurchaseItems(req: AuthenticatedRequest, res: Response) {
  const shopId = req.shopId || memoryStore.shop.id;
  const { items } = purchaseItemsAddSchema.parse(req.body);

  const added: any[] = [];
  for (const item of items) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    // Prevent duplicate entries
    const existing = memoryStore.purchaseItems.find(
      p => p.shopId === shopId && p.itemName.toLowerCase() === trimmed.toLowerCase()
    );
    if (!existing) {
      const record = {
        id: uuidv4(),
        shopId,
        itemName: trimmed,
        checked: false,
        createdAt: new Date()
      };
      memoryStore.purchaseItems.push(record);
      added.push(record);
    }
  }

  return res.status(201).json({
    success: true,
    addedCount: added.length,
    items: memoryStore.purchaseItems.filter(p => p.shopId === shopId).map(i => ({
      id: i.id,
      name: i.itemName,
      checked: i.checked
    }))
  });
}

export async function removePurchaseItem(req: AuthenticatedRequest, res: Response) {
  const shopId = req.shopId || memoryStore.shop.id;
  const id = req.query.id as string;

  if (!id) {
    // Clear entire list
    memoryStore.purchaseItems = memoryStore.purchaseItems.filter(p => p.shopId !== shopId);
    return res.json({ success: true, message: 'Purchase list cleared.' });
  }

  memoryStore.purchaseItems = memoryStore.purchaseItems.filter(
    p => !(p.shopId === shopId && p.id === id)
  );

  return res.json({ success: true, message: 'Item removed.' });
}
