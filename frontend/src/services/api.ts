import { Customer, ParseResult } from '../types';
import { parseLocal } from './parseLocal';
import { offlineQueue, QueuedAction } from './offlineQueue';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

export async function parseWithApi(
  transcript: string,
  language: string,
  customers: Customer[]
): Promise<ParseResult> {
  const customerNames = customers.map(c => c.name);

  if (!navigator.onLine) {
    return parseLocal(transcript, customers);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);

    const res = await fetch(`${API_BASE}/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript,
        language,
        customers: customerNames
      }),
      signal: controller.signal
    });

    clearTimeout(timeout);

    if (!res.ok) throw new Error(`API ${res.status}`);
    const j = await res.json();
    return {
      intent: j.intent || 'unknown',
      customer: j.customer || null,
      amount: typeof j.amount === 'number' ? j.amount : null,
      items: Array.isArray(j.items) ? j.items : [],
      confidence: j.confidence,
      needs_clarification: j.needs_clarification,
      clarification_question: j.clarification_question
    };
  } catch (err) {
    console.warn('[ApiClient] API parse failed. Using local regex fallback:', err);
    return parseLocal(transcript, customers);
  }
}

export async function fetchCustomersApi(): Promise<{ customers: Customer[]; totalPending: number }> {
  try {
    const res = await fetch(`${API_BASE}/customers`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const customers = data.customers.map((c: any) => ({
      id: c.id,
      name: c.name,
      balance: c.balanceRupees ?? (c.balancePaise / 100),
      alias: c.aliases || [],
      phone: c.phone
    }));
    return {
      customers,
      totalPending: data.totalPendingRupees ?? (data.totalPendingPaise / 100)
    };
  } catch (e) {
    console.warn('[ApiClient] Failed to fetch customers from server. Using local cache.');
    const cached = offlineQueue.loadCache();
    if (cached && cached.customers) {
      return {
        customers: cached.customers,
        totalPending: cached.customers.reduce((s: number, c: any) => s + c.balance, 0)
      };
    }
    return {
      customers: [
        { id: '1', name: 'Ramesh', balance: 500, alias: ['ரமேஷ்', 'रमेश'] },
        { id: '2', name: 'Suresh', balance: 1200, alias: ['சுரேஷ்', 'सुरेश'] },
        { id: '3', name: 'Lakshmi', balance: 0, alias: ['லட்சுமி', 'लक्ष्मी'] }
      ],
      totalPending: 1700
    };
  }
}

export async function postTransactionApi(params: {
  customerName: string;
  type: 'credit' | 'payment' | 'clear';
  amount: number;
  confirmed: boolean;
  source: 'voice' | 'typed';
  rawTranscript?: string;
  idempotencyKey: string;
}): Promise<any> {
  if (!navigator.onLine) {
    // Queue offline
    offlineQueue.enqueue({
      idempotencyKey: params.idempotencyKey,
      type: 'ADD_TRANSACTION',
      payload: params
    });
    return { queued: true };
  }

  try {
    const res = await fetch(`${API_BASE}/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': params.idempotencyKey
      },
      body: JSON.stringify(params)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn('[ApiClient] Network error posting tx. Enqueueing offline.');
    offlineQueue.enqueue({
      idempotencyKey: params.idempotencyKey,
      type: 'ADD_TRANSACTION',
      payload: params
    });
    return { queued: true };
  }
}

export async function syncOfflineApi(actions: QueuedAction[]): Promise<string[]> {
  if (!actions.length) return [];
  try {
    const res = await fetch(`${API_BASE}/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lastSyncTimestamp: 0,
        actions
      })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.processedKeys || [];
  } catch (e) {
    console.warn('[ApiClient] Background sync attempt failed.');
    return [];
  }
}

export async function fetchDailySummaryApi(): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/summary/daily`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    return null;
  }
}
