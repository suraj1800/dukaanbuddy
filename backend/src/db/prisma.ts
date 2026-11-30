import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

// Resilient in-memory store fallback for demo & rapid testing when Postgres is not running
export interface MemoryCustomer {
  id: string;
  shopId: string;
  name: string;
  phone: string | null;
  balancePaise: bigint;
  aliases: string[];
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface MemoryTransaction {
  id: string;
  shopId: string;
  customerId: string;
  customerName: string;
  type: string;
  amountPaise: bigint;
  previousBalancePaise: bigint;
  newBalancePaise: bigint;
  source: string;
  rawTranscript: string | null;
  confirmed: boolean;
  idempotencyKey: string;
  createdAt: Date;
}

export interface MemoryPurchaseItem {
  id: string;
  shopId: string;
  itemName: string;
  checked: boolean;
  createdAt: Date;
}

export interface MemoryShop {
  id: string;
  name: string;
  ownerPhone: string;
  defaultLanguage: string;
}

// Initial demo seed data matching index.html
export const memoryStore = {
  shop: {
    id: 'demo-shop-1',
    name: 'Murugan Maligai Kadai',
    ownerPhone: '+919876543210',
    defaultLanguage: 'ta'
  } as MemoryShop,
  customers: [
    {
      id: 'cust-1',
      shopId: 'demo-shop-1',
      name: 'Ramesh',
      phone: '+919800000001',
      balancePaise: BigInt(50000), // ₹500
      aliases: ['ரமேஷ்', 'रमेश'],
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: 'cust-2',
      shopId: 'demo-shop-1',
      name: 'Suresh',
      phone: '+919800000002',
      balancePaise: BigInt(120000), // ₹1200
      aliases: ['சுரேஷ்', 'सुरेश'],
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: 'cust-3',
      shopId: 'demo-shop-1',
      name: 'Lakshmi',
      phone: '+919800000003',
      balancePaise: BigInt(0), // ₹0
      aliases: ['லட்சுமி', 'लक्ष्मी'],
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ] as MemoryCustomer[],
  transactions: [] as MemoryTransaction[],
  purchaseItems: [] as MemoryPurchaseItem[],
  idempotencyKeys: new Set<string>()
};
