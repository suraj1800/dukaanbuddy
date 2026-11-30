export type Language = 'en' | 'ta' | 'hi';

export type Intent =
  | 'add_credit'
  | 'add_payment'
  | 'check_balance'
  | 'clear_credit'
  | 'delete_customer'
  | 'add_items'
  | 'daily_summary'
  | 'unknown';

export interface Customer {
  id: string;
  name: string;
  balance: number; // in Rupees
  alias?: string[];
  phone?: string;
}

export interface Transaction {
  id?: string;
  ts: number;
  type: 'credit' | 'payment' | 'clear';
  customer: string;
  amount: number;
  confirmed?: boolean;
}

export interface Message {
  id: string;
  who: 'bot' | 'user';
  text: string;
  ts: number;
}

export interface ParseResult {
  intent: Intent;
  customer: string | null;
  amount: number | null;
  items: string[];
  confidence?: number;
  needs_clarification?: boolean;
  clarification_question?: string | null;
}

export type PendingAction =
  | { kind: 'confirm'; action: ParseResult }
  | { kind: 'need'; field: 'customer' | 'amount'; action: ParseResult };

export interface DailySummaryData {
  creditCount: number;
  creditTotal: number;
  paymentCount: number;
  paymentTotal: number;
  netChange: number;
  totalStoreOutstanding: number;
  purchaseListCount: number;
}
