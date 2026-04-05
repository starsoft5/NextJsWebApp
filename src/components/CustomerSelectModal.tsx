"use client";

import { useEffect, useRef, useState } from "react";
import { User, userApi } from "@/lib/api";

interface CustomerSelectModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (user: User) => void;
}

export default function CustomerSelectModal({
  open,
  onClose,
  onSelect,
}: CustomerSelectModalProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const fetchUsers = () => {
    setLoading(true);
    userApi
      .getAll()
      .then((res) => {
        const sorted = [...res.data].sort((a, b) =>
          (a.name ?? "").localeCompare(b.name ?? "")
        );
        setUsers(sorted);
      })
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (open) {
      setSearch("");
      setShowNewForm(false);
      setFormError("");
      fetchUsers();
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  if (!open) return null;

  const filtered = users.filter((u) =>
    (u.name ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const handleNewCustomer = async () => {
    if (!newName.trim()) {
      setFormError("Name is required.");
      return;
    }
    if (!newEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      setFormError("A valid email is required.");
      return;
    }
    if (!newPhone.trim()) {
      setFormError("Phone is required.");
      return;
    }
    setFormError("");
    setSaving(true);
    try {
      const res = await userApi.create({
        name: newName.trim(),
        email: newEmail.trim(),
        phone: newPhone.trim(),
      });
      onSelect(res.data);
      onClose();
    } catch {
      setFormError("Failed to create customer.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div
        className="relative z-10 flex w-full max-w-md flex-col rounded-xl bg-[var(--card-bg)] shadow-2xl"
        style={{ maxHeight: "80vh" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <h2 className="text-lg font-semibold">Select Customer</h2>
          <button
            onClick={onClose}
            className="rounded-md p-1 hover:bg-gray-100"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Search + Add New toggle */}
        <div className="border-b border-[var(--border)] px-5 py-3">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              placeholder="Search by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 rounded-lg border border-[var(--border)] px-3 py-2 text-sm outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
            />
            <button
              type="button"
              onClick={() => {
                setShowNewForm(!showNewForm);
                setNewName(search);
                setNewEmail("");
                setNewPhone("");
                setFormError("");
              }}
              className="whitespace-nowrap rounded-lg bg-[var(--success)] px-3 py-2 text-xs font-medium text-white transition-colors hover:opacity-90"
            >
              + New
            </button>
          </div>
        </div>

        {/* New customer form */}
        {showNewForm && (
          <div className="border-b border-[var(--border)] bg-gray-50 px-5 py-3 space-y-2">
            <p className="text-xs font-semibold text-gray-600">New Customer</p>
            <input
              type="text"
              placeholder="Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] px-3 py-1.5 text-sm outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
            />
            <input
              type="email"
              placeholder="Email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] px-3 py-1.5 text-sm outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
            />
            <input
              type="tel"
              placeholder="Phone"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] px-3 py-1.5 text-sm outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]"
            />
            {formError && <p className="text-xs text-red-500">{formError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="rounded-md border border-[var(--border)] px-3 py-1 text-xs font-medium hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleNewCustomer}
                className="rounded-md bg-[var(--primary)] px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-50"
              >
                {saving ? "Saving..." : "Create & Select"}
              </button>
            </div>
          </div>
        )}

        {/* Results */}
        <div className="flex-1 overflow-y-auto px-2 py-2">
          {loading ? (
            <p className="py-6 text-center text-sm text-gray-400">Loading...</p>
          ) : filtered.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">
              {search ? "No matching customers found" : "No customers available"}
            </p>
          ) : (
            filtered.map((user, idx) => (
              <button
                key={user.user_Id ?? idx}
                type="button"
                onClick={() => {
                  onSelect(user);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-gray-100"
              >
                <div>
                  <div className="font-medium">{user.name}</div>
                  <div className="text-xs text-gray-500">
                    {user.email} &middot; {user.phone}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
