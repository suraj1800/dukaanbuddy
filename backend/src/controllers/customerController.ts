import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { customerCreateSchema, customerUpdateSchema } from '../validation/schemas';
import { memoryStore } from '../db/prisma';

export async function getCustomers(req: AuthenticatedRequest, res: Response) {
  const shopId = req.shopId || memoryStore.shop.id;

  const active = memoryStore.customers.filter(c => c.shopId === shopId && !c.isDeleted);
  // Sort descending by balance
  active.sort((a, b) => Number(b.balancePaise - a.balancePaise));

  const totalPaise = active.reduce((acc, c) => acc + c.balancePaise, BigInt(0));

  return res.json({
    success: true,
    customers: active.map(c => ({
      id: c.id,
      shopId: c.shopId,
      name: c.name,
      phone: c.phone,
      balancePaise: Number(c.balancePaise),
      balanceRupees: Number(c.balancePaise) / 100,
      aliases: c.aliases,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt
    })),
    totalPendingPaise: Number(totalPaise),
    totalPendingRupees: Number(totalPaise) / 100
  });
}

export async function createCustomer(req: AuthenticatedRequest, res: Response) {
  const shopId = req.shopId || memoryStore.shop.id;
  const data = customerCreateSchema.parse(req.body);

  const existing = memoryStore.customers.find(
    c => c.shopId === shopId && !c.isDeleted && c.name.toLowerCase() === data.name.toLowerCase()
  );
  if (existing) {
    return res.status(409).json({
      success: false,
      error: { code: 'CUSTOMER_EXISTS', message: `Customer '${data.name}' already exists.` }
    });
  }

  const newCust = {
    id: `cust-${Date.now()}`,
    shopId,
    name: data.name,
    phone: data.phone || null,
    balancePaise: BigInt(0),
    aliases: data.aliases || [],
    isDeleted: false,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  memoryStore.customers.push(newCust);

  return res.status(201).json({
    success: true,
    customer: {
      ...newCust,
      balancePaise: Number(newCust.balancePaise),
      balanceRupees: 0
    }
  });
}

export async function updateCustomer(req: AuthenticatedRequest, res: Response) {
  const shopId = req.shopId || memoryStore.shop.id;
  const id = req.params.id || (req.query.id as string);
  const data = customerUpdateSchema.parse(req.body);

  const cust = memoryStore.customers.find(c => c.shopId === shopId && c.id === id && !c.isDeleted);
  if (!cust) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Customer not found.' }
    });
  }

  if (data.name) cust.name = data.name;
  if (data.phone !== undefined) cust.phone = data.phone || null;
  if (data.aliases) cust.aliases = data.aliases;
  cust.updatedAt = new Date();

  return res.json({
    success: true,
    customer: {
      ...cust,
      balancePaise: Number(cust.balancePaise),
      balanceRupees: Number(cust.balancePaise) / 100
    }
  });
}

export async function deleteCustomer(req: AuthenticatedRequest, res: Response) {
  const shopId = req.shopId || memoryStore.shop.id;
  const id = req.params.id || (req.query.id as string);

  const cust = memoryStore.customers.find(c => c.shopId === shopId && c.id === id && !c.isDeleted);
  if (!cust) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Customer not found.' }
    });
  }

  // Soft delete for DPDP right to erasure + financial preservation
  cust.isDeleted = true;
  cust.updatedAt = new Date();

  return res.json({
    success: true,
    message: `Customer ${cust.name} deleted successfully.`
  });
}

export async function getCustomerBalance(req: AuthenticatedRequest, res: Response) {
  const shopId = req.shopId || memoryStore.shop.id;
  const id = req.params.id;

  const cust = memoryStore.customers.find(c => c.shopId === shopId && c.id === id && !c.isDeleted);
  if (!cust) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Customer not found.' }
    });
  }

  return res.json({
    success: true,
    customerId: cust.id,
    customerName: cust.name,
    balancePaise: Number(cust.balancePaise),
    balanceRupees: Number(cust.balancePaise) / 100
  });
}
