"use client";

import { useEffect, useRef, useState } from "react";
import { InventoryItem, inventoryApi } from "@/lib/api";

interface InventorySearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (item: InventoryItem) => void;
}

export default function InventorySearchModal({
  open,
  onClose,
  onSelect,
}: InventorySearchModalProps) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setSearch("");
      setLoading(true);
      inventoryApi
        .getAll()
        .then((res) => setItems(res.data))
        .catch(() => setItems([]))
        .finally(() => setLoading(false));
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  if (!open) return null;

  const filtered = items.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.sku.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 flex w-full max-w-md flex-col rounded-xl bg-[var(--card-bg)] shadow-2xl"
           style={{ maxHeight: "80vh" }}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <h2 className="text-lg font-semibold">Select Product</h2>
          <button
            onClick={onClose}
            className="rounded-md p-1 hover:bg-gray-100"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Search input */}
        <div className="border-b border-[var(--border)] px-5 py-3">
          <input
            ref={inputRef}
            type="text"
            placeholder="Search by name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] px-3 py-2 text-sm outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
          />
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto px-2 py-2">
          {loading ? (
            <p className="py-6 text-center text-sm text-gray-400">Loading...</p>
          ) : filtered.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">
              {search ? "No matching items found" : "No inventory items available"}
            </p>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.inventoryItem_Id ?? idx}
                type="button"
                onClick={() => {
                  onSelect(item);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-gray-100"
              >
                <div>
                  <div className="font-medium">{item.name}</div>
                  <div className="text-xs text-gray-500">
                    SKU: {item.sku} &middot; Stock: {item.quantity}
                  </div>
                </div>
                <span className="ml-3 whitespace-nowrap text-sm font-medium text-gray-600">
                  ${item.price.toFixed(2)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
