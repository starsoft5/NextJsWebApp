"use client";

import Link from "next/link";

const cards = [
  {
    title: "Customers",
    description: "Manage customer accounts, contact information and profiles.",
    href: "/customers",
    color: "bg-blue-500",
  },
  {
    title: "Inventory",
    description: "Track products, stock levels, pricing and SKUs.",
    href: "/inventory",
    color: "bg-emerald-500",
  },
  {
    title: "Orders",
    description: "Create and manage customer orders with line items.",
    href: "/orders",
    color: "bg-violet-500",
  },
];

export default function DashboardPage() {
  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Dashboard</h1>
      <p className="mb-8 text-gray-500">
        Welcome to the Management App. Select a module to get started.
      </p>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="group overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card-bg)] shadow-sm transition-shadow hover:shadow-md"
          >
            <div className={`h-2 ${card.color}`} />
            <div className="p-5">
              <h2 className="mb-1 text-lg font-semibold group-hover:text-[var(--primary)]">
                {card.title}
              </h2>
              <p className="text-sm text-gray-500">{card.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
