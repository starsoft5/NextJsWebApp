"use client";

import { useEffect, useState } from "react";
import { Order, OrderItem, InventoryItem, User, orderApi, inventoryApi } from "@/lib/api";
import DataTable from "@/components/DataTable";
import Modal from "@/components/Modal";
import InventorySearchModal from "@/components/InventorySearchModal";
import CustomerSelectModal from "@/components/CustomerSelectModal";

interface OrderForm {
  orderDate: string;
  customerName: string;
  totalAmount: number;
  orderItems: OrderItem[];
}

const emptyOrderItem: OrderItem = {
  inventoryItem_Id: 0,
  productName: "",
  quantity: 1,
  unitPrice: 0,
};

const emptyOrder: OrderForm = {
  orderDate: "",
  customerName: "",
  totalAmount: 0,
  orderItems: [],
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Order | null>(null);
  const [form, setForm] = useState<OrderForm>(emptyOrder);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchIdx, setSearchIdx] = useState<number>(-1);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [customerModalOpen, setCustomerModalOpen] = useState(false);

  const validate = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (!form.orderDate) errs.orderDate = "Order date is required.";
    if (!form.customerName.trim()) errs.customerName = "Customer name is required.";
    else if (form.customerName.trim().length < 2) errs.customerName = "Customer name must be at least 2 characters.";
    if (form.orderItems.length === 0) errs.orderItems = "At least one order item is required.";
    form.orderItems.forEach((item, idx) => {
      if (!item.productName) errs[`product_${idx}`] = "Select a product.";
      if (item.quantity < 1) errs[`quantity_${idx}`] = "Quantity must be at least 1.";
      if (item.unitPrice <= 0) errs[`unitPrice_${idx}`] = "Unit price must be greater than zero.";
    });
    return errs;
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await orderApi.getAll();
      setOrders(res.data);
      setError("");
    } catch {
      setError("Failed to load orders. Make sure the API is running.");
    } finally {
      setLoading(false);
    }
  };

  const fetchInventory = async () => {
    try {
      const res = await inventoryApi.getAll();
      setInventoryItems(res.data);
    } catch {
      setInventoryItems([]);
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchInventory();
  }, []);

  // Recalculate total whenever order items change
  const recalcTotal = (items: OrderItem[]) =>
    items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyOrder,
      orderDate: new Date().toISOString().slice(0, 10),
      orderItems: [],
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (order: Order) => {
    setEditing(order);
    // Convert UTC date to local date string for the date input
    const localDate = new Date(order.orderDate).toLocaleDateString("en-CA"); // "YYYY-MM-DD"
    setForm({
      orderDate: localDate,
      customerName: order.customerName,
      totalAmount: order.totalAmount,
      orderItems: order.orderItems.map((oi) => {
        const inv = inventoryItems.find((item) => item.inventoryItem_Id === oi.inventoryItem_Id);
        return { ...oi, productName: inv?.name ?? oi.productName ?? "" };
      }),
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleDelete = async (order: Order) => {
    if (!confirm(`Delete order #${order.order_Id}?`)) return;
    try {
      await orderApi.delete(order.order_Id);
      fetchOrders();
    } catch {
      alert("Failed to delete order.");
    }
  };

  const addLineItem = () => {
    const newItems = [...form.orderItems, { ...emptyOrderItem }];
    setForm({ ...form, orderItems: newItems, totalAmount: recalcTotal(newItems) });
  };

  const updateLineItem = (
    index: number,
    field: keyof OrderItem,
    value: string | number
  ) => {
    const newItems = form.orderItems.map((item, i) =>
      i === index ? { ...item, [field]: value } : item
    );
    setForm({ ...form, orderItems: newItems, totalAmount: recalcTotal(newItems) });
  };

  const openProductSearch = (index: number) => {
    setSearchIdx(index);
    setSearchOpen(true);
  };

  const handleProductSelect = (item: InventoryItem) => {
    if (searchIdx < 0) return;
    const newItems = form.orderItems.map((oi, i) =>
      i === searchIdx
        ? { ...oi, inventoryItem_Id: item.inventoryItem_Id, productName: item.name, unitPrice: item.price }
        : oi
    );
    setForm({ ...form, orderItems: newItems, totalAmount: recalcTotal(newItems) });
  };

  const removeLineItem = (index: number) => {
    const newItems = form.orderItems.filter((_, i) => i !== index);
    setForm({ ...form, orderItems: newItems, totalAmount: recalcTotal(newItems) });
  };

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const cleanedItems = form.orderItems.map(({ productName, inventoryItem_Id, ...rest }) => ({
        ...rest,
        InventoryItem_Id: inventoryItem_Id ?? 0,
      }));
      // Append noon time to avoid timezone date shift
      const orderDate = form.orderDate + "T12:00:00";
      const payload = { ...form, orderDate, orderItems: cleanedItems, totalAmount: recalcTotal(form.orderItems) };
      if (editing) {
        await orderApi.update(editing.order_Id, payload);
      } else {
        await orderApi.create(payload);
      }
      setModalOpen(false);
      fetchOrders();
    } catch {
      alert("Failed to save order.");
    }
  };

  const columns = [
    { key: "order_Id", header: "ID" },
    { key: "orderDate", header: "Date",
      render: (row: Record<string, unknown>) => {
        const d = String(row.orderDate);
        // If it contains "T", it's a UTC datetime — parse and display as local
        if (d.includes("T")) {
          const date = new Date(d);
          return date.toLocaleDateString("en-CA");
        }
        return d.slice(0, 10);
      },
    },
    { key: "customerName", header: "Customer" },
    {
      key: "totalAmount",
      header: "Total",
      render: (row: Record<string, unknown>) =>
        `$${Number(row.totalAmount).toFixed(2)}`,
    },
    {
      key: "orderItems",
      header: "Items",
      render: (row: Record<string, unknown>) =>
        `${(row.orderItems as OrderItem[])?.length ?? 0}`,
    },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Orders</h1>
          <p className="text-sm text-gray-500">Manage customer orders</p>
        </div>
        <button
          onClick={openCreate}
          className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--primary-hover)]"
        >
          + New Order
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : (
        <DataTable
          columns={columns}
          data={orders as unknown as Record<string, unknown>[]}
          onEdit={(row) => openEdit(row as unknown as Order)}
          onDelete={(row) => handleDelete(row as unknown as Order)}
          keyField="order_Id"
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Order" : "New Order"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Parent order fields */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Order Date
              </label>
              <input
                type="date"
                value={form.orderDate}
                onChange={(e) =>
                  setForm({ ...form, orderDate: e.target.value })
                }
                className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-1 ${errors.orderDate ? "border-red-400 focus:border-red-400 focus:ring-red-300" : "border-[var(--border)] focus:border-[var(--primary)] focus:ring-[var(--primary)]"}`}
              />
              {errors.orderDate && <p className="mt-1 text-xs text-red-500">{errors.orderDate}</p>}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">
                Customer Name
              </label>
              <button
                type="button"
                onClick={() => setCustomerModalOpen(true)}
                className={`flex w-full items-center justify-between rounded-lg border bg-white px-3 py-2 text-left text-sm outline-none focus:ring-1 ${errors.customerName ? "border-red-400 focus:border-red-400 focus:ring-red-300" : "border-[var(--border)] hover:border-[var(--primary)] focus:border-[var(--primary)] focus:ring-[var(--primary)]"}`}
              >
                <span className={form.customerName ? "" : "text-gray-400"}>
                  {form.customerName || "Select customer..."}
                </span>
                <svg className="h-4 w-4 shrink-0 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m9.12 0a4 4 0 10-5.24 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>
              {errors.customerName && <p className="mt-1 text-xs text-red-500">{errors.customerName}</p>}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-gray-50 p-3 text-right text-sm font-semibold">
            Total: ${form.totalAmount.toFixed(2)}
          </div>

          {/* Child order items */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Order Items</h3>
              <button
                type="button"
                onClick={addLineItem}
                className="rounded-md bg-[var(--success)] px-3 py-1 text-xs font-medium text-white transition-colors hover:opacity-90"
              >
                + Add Item
              </button>
            </div>

            {errors.orderItems && <p className="text-xs text-red-500">{errors.orderItems}</p>}

            {form.orderItems.length === 0 && !errors.orderItems && (
              <p className="py-4 text-center text-sm text-gray-400">
                No items added yet. Click &quot;+ Add Item&quot; to begin.
              </p>
            )}

            <div className="space-y-3">
              {form.orderItems.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-[var(--border)] bg-white p-3"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-500">
                      Item #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeLineItem(idx)}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">
                        Product
                      </label>
                      <button
                        type="button"
                        onClick={() => openProductSearch(idx)}
                        className={`flex w-full items-center justify-between rounded-md border bg-white px-2 py-1.5 text-left text-sm outline-none focus:ring-1 ${errors[`product_${idx}`] ? "border-red-400 focus:border-red-400 focus:ring-red-300" : "border-[var(--border)] hover:border-[var(--primary)] focus:border-[var(--primary)] focus:ring-[var(--primary)]"}`}
                      >
                        <span className={item.productName ? "" : "text-gray-400"}>
                          {item.productName || "Select product..."}
                        </span>
                        <svg className="h-4 w-4 shrink-0 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                      </button>
                      {errors[`product_${idx}`] && <p className="mt-1 text-xs text-red-500">{errors[`product_${idx}`]}</p>}
                      <input type="hidden" value={item.inventoryItem_Id || ""} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">
                        Quantity
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) =>
                          updateLineItem(
                            idx,
                            "quantity",
                            Number(e.target.value)
                          )
                        }
                        className={`w-full rounded-md border px-2 py-1.5 text-sm outline-none focus:ring-1 ${errors[`quantity_${idx}`] ? "border-red-400 focus:border-red-400 focus:ring-red-300" : "border-[var(--border)] focus:border-[var(--primary)] focus:ring-[var(--primary)]"}`}
                      />
                      {errors[`quantity_${idx}`] && <p className="mt-1 text-xs text-red-500">{errors[`quantity_${idx}`]}</p>}
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">
                        Unit Price
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={0.01}
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateLineItem(
                            idx,
                            "unitPrice",
                            Number(e.target.value)
                          )
                        }
                        className={`w-full rounded-md border px-2 py-1.5 text-sm outline-none focus:ring-1 ${errors[`unitPrice_${idx}`] ? "border-red-400 focus:border-red-400 focus:ring-red-300" : "border-[var(--border)] focus:border-[var(--primary)] focus:ring-[var(--primary)]"}`}
                      />
                      {errors[`unitPrice_${idx}`] && <p className="mt-1 text-xs text-red-500">{errors[`unitPrice_${idx}`]}</p>}
                    </div>
                  </div>
                  <div className="mt-2 text-right text-xs text-gray-500">
                    Subtotal: ${(item.quantity * item.unitPrice).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium transition-colors hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--primary-hover)]"
            >
              {editing ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </Modal>

      <InventorySearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={handleProductSelect}
      />

      <CustomerSelectModal
        open={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        onSelect={(user: User) => setForm({ ...form, customerName: user.name })}
      />
    </div>
  );
}
