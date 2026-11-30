import React from 'react';
import { Customer } from '../types';

interface DashboardProps {
  customers: Customer[];
  purchaseList: string[];
  totalPending: number;
  onClearCustomerCredit: (customer: Customer) => void;
  onDeleteCustomer: (customer: Customer) => void;
  onRemovePurchaseItem: (index: number) => void;
  onResetDemoData: () => void;
  onRequestDailySummary: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  customers,
  purchaseList,
  totalPending,
  onClearCustomerCredit,
  onDeleteCustomer,
  onRemovePurchaseItem,
  onResetDemoData,
  onRequestDailySummary
}) => {
  const sortedCustomers = [...customers].sort((a, b) => b.balance - a.balance);

  return (
    <section className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-left">
      {/* Customers & balances Card */}
      <div className="border-2 border-black rounded-[22px] bg-white p-4 flex flex-col justify-between">
        <div>
          <h2 className="text-lg font-bold mb-2.5 text-black">
            Customers &amp; balances
          </h2>

          <div className="flex flex-col">
            {sortedCustomers.length === 0 ? (
              <div className="py-2 text-sm text-[#555]">— No customers recorded —</div>
            ) : (
              sortedCustomers.map((c) => (
                <div
                  key={c.id || c.name}
                  className="flex items-center justify-between gap-2 py-2 border-b border-[#d9d9d9] last:border-b-0 text-base"
                >
                  <span className="font-medium text-black break-words">{c.name}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-bold text-black">₹{c.balance}</span>
                    <button
                      type="button"
                      title={`Clear ${c.name}'s credit to ₹0`}
                      aria-label={`Clear credit of ${c.name}`}
                      onClick={() => onClearCustomerCredit(c)}
                      className="border-2 border-black rounded-[10px] px-2 py-0.5 text-xs font-bold hover:bg-[#eee] transition-colors"
                    >
                      ₹0
                    </button>
                    <button
                      type="button"
                      title={`Delete ${c.name}`}
                      aria-label={`Delete ${c.name}`}
                      onClick={() => onDeleteCustomer(c)}
                      className="border-2 border-black rounded-[10px] px-2 py-0.5 text-xs font-bold hover:bg-[#eee] transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="text-sm font-semibold text-black mt-3 pt-2 border-t border-[#d9d9d9] flex justify-between items-center">
          <span>Total pending: ₹{totalPending}</span>
          <button
            type="button"
            onClick={onRequestDailySummary}
            className="border-2 border-black rounded-xl px-2.5 py-1 text-xs font-bold hover:bg-[#eee] transition-colors"
          >
            📊 Daily Summary
          </button>
        </div>
      </div>

      {/* Purchase list Card */}
      <div className="border-2 border-black rounded-[22px] bg-white p-4 flex flex-col justify-between">
        <div>
          <h2 className="text-lg font-bold mb-2.5 text-black">
            Purchase list
          </h2>

          <div className="flex flex-col">
            {purchaseList.length === 0 ? (
              <div className="py-2 text-sm text-[#555]">—</div>
            ) : (
              purchaseList.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 py-2 border-b border-[#d9d9d9] last:border-b-0 text-base"
                >
                  <span className="font-medium text-black break-words">{item}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${item}`}
                    onClick={() => onRemovePurchaseItem(idx)}
                    className="border-2 border-black rounded-[10px] px-2 py-0.5 text-xs font-bold hover:bg-[#eee] transition-colors"
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="mt-4 pt-2 flex justify-between items-center">
          <button
            type="button"
            onClick={onResetDemoData}
            className="text-xs text-black underline hover:no-underline font-medium p-0 bg-transparent border-none cursor-pointer"
          >
            Reset demo data
          </button>
          <span className="text-xs text-black font-medium">
            {purchaseList.length} items
          </span>
        </div>
      </div>
    </section>
  );
};
