"use client";

import { useEffect, useState } from "react";
import { InventoryItem, inventoryApi } from "@/lib/api";
import DataTable from "@/components/DataTable";
import Modal from "@/components/Modal";

const emptyItem: Omit<InventoryItem, "inventoryItem_Id"> = {
  name: "",
  description: "",
  quantity: 0,
  price: 0,
  sku: "",
};

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState(emptyItem);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Name is required.";
    else if (form.name.trim().length < 2) errs.name = "Name must be at least 2 characters.";
    if (!form.description.trim()) errs.description = "Description is required.";
    if (!form.sku.trim()) errs.sku = "SKU is required.";
    if (form.quantity < 0) errs.quantity = "Quantity cannot be negative.";
    if (form.price < 0) errs.price = "Price cannot be negative.";
    else if (form.price === 0) errs.price = "Price must be greater than zero.";
    return errs;
  };

  const fetchItems = async () => {
    try {
      setLoading(true);
      const res = await inventoryApi.getAll();
      setItems(res.data);
      setError("");
    } catch {
      setError("Failed to load inventory. Make sure the API is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyItem);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditing(item);
    setForm({
      name: item.name,
      description: item.description,
      quantity: item.quantity,
      price: item.price,
      sku: item.sku,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleDelete = async (item: InventoryItem) => {
    if (!confirm(`Delete item "${item.name}"?`)) return;
    try {
      await inventoryApi.delete(item.inventoryItem_Id);
      fetchItems();
    } catch {
      alert("Failed to delete item.");
    }
  };

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    try {
      if (editing) {
        await inventoryApi.update(editing.inventoryItem_Id, form);
      } else {
        await inventoryApi.create(form);
      }
      setModalOpen(false);
      fetchItems();
    } catch {
      alert("Failed to save item.");
    }
  };

  const columns = [
    { key: "inventoryItem_Id", header: "ID" },
    { key: "name", header: "Name" },
    { key: "description", header: "Description" },
    { key: "sku", header: "SKU" },
    { key: "quantity", header: "Qty" },
    {
      key: "price",
      header: "Price",
      render: (row: Record<string, unknown>) =>
        `$${Number(row.price).toFixed(2)}`,
    },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Inventory</h1>
          <p className="text-sm text-gray-500">Manage products and stock</p>
        </div>
        <button
          onClick={openCreate}
          className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--primary-hover)]"
        >
          + Add Item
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
          data={items as unknown as Record<string, unknown>[]}
          onEdit={(row) => openEdit(row as unknown as InventoryItem)}
          onDelete={(row) => handleDelete(row as unknown as InventoryItem)}
          keyField="inventoryItem_Id"
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Inventory Item" : "Add Inventory Item"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-1 ${errors.name ? "border-red-400 focus:border-red-400 focus:ring-red-300" : "border-[var(--border)] focus:border-[var(--primary)] focus:ring-[var(--primary)]"}`}
            />
            {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              rows={3}
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-1 ${errors.description ? "border-red-400 focus:border-red-400 focus:ring-red-300" : "border-[var(--border)] focus:border-[var(--primary)] focus:ring-[var(--primary)]"}`}
            />
            {errors.description && <p className="mt-1 text-xs text-red-500">{errors.description}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">SKU</label>
            <input
              type="text"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-1 ${errors.sku ? "border-red-400 focus:border-red-400 focus:ring-red-300" : "border-[var(--border)] focus:border-[var(--primary)] focus:ring-[var(--primary)]"}`}
            />
            {errors.sku && <p className="mt-1 text-xs text-red-500">{errors.sku}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Quantity
              </label>
              <input
                type="number"
                min={0}
                value={form.quantity}
                onChange={(e) =>
                  setForm({ ...form, quantity: Number(e.target.value) })
                }
                className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-1 ${errors.quantity ? "border-red-400 focus:border-red-400 focus:ring-red-300" : "border-[var(--border)] focus:border-[var(--primary)] focus:ring-[var(--primary)]"}`}
              />
              {errors.quantity && <p className="mt-1 text-xs text-red-500">{errors.quantity}</p>}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Price</label>
              <input
                type="number"
                min={0}
                step={0.01}
                value={form.price}
                onChange={(e) =>
                  setForm({ ...form, price: Number(e.target.value) })
                }
                className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-1 ${errors.price ? "border-red-400 focus:border-red-400 focus:ring-red-300" : "border-[var(--border)] focus:border-[var(--primary)] focus:ring-[var(--primary)]"}`}
              />
              {errors.price && <p className="mt-1 text-xs text-red-500">{errors.price}</p>}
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
    </div>
  );
}
