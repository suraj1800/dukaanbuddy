export interface QueuedAction {
  idempotencyKey: string;
  type: 'ADD_TRANSACTION' | 'ADD_CUSTOMER' | 'CLEAR_CUSTOMER' | 'DELETE_CUSTOMER' | 'ADD_PURCHASE_ITEM' | 'REMOVE_PURCHASE_ITEM';
  payload: Record<string, any>;
  timestamp: number;
}

const QUEUE_KEY = 'kirana.offline.queue.v1';
const CACHE_KEY = 'kirana.offline.cache.v1';

export class OfflineQueueManager {
  private queue: QueuedAction[] = [];

  constructor() {
    this.loadQueue();
  }

  private loadQueue() {
    try {
      const data = localStorage.getItem(QUEUE_KEY);
      if (data) {
        this.queue = JSON.parse(data);
      }
    } catch (_) {
      this.queue = [];
    }
  }

  private saveQueue() {
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(this.queue));
    } catch (_) {}
  }

  enqueue(action: Omit<QueuedAction, 'timestamp'>) {
    const fullAction: QueuedAction = {
      ...action,
      timestamp: Date.now()
    };
    this.queue.push(fullAction);
    this.saveQueue();
    console.log(`[OfflineQueue] Enqueued action ${action.type} (${action.idempotencyKey}). Total queued: ${this.queue.length}`);
  }

  getQueue(): QueuedAction[] {
    return [...this.queue];
  }

  clearProcessed(keys: string[]) {
    const keySet = new Set(keys);
    this.queue = this.queue.filter(a => !keySet.has(a.idempotencyKey));
    this.saveQueue();
  }

  getPendingCount(): number {
    return this.queue.length;
  }

  // Local state cache
  saveCache(data: any) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  loadCache(): any | null {
    try {
      const data = localStorage.getItem(CACHE_KEY);
      return data ? JSON.parse(data) : null;
    } catch (_) {
      return null;
    }
  }
}

export const offlineQueue = new OfflineQueueManager();
