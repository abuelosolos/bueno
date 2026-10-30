"use client";

import { Plus } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { FramedImage } from "@/components/product/FramedImage";
import { StatusPill } from "@/components/account/StatusPill";

export type OrderRow = {
  id: string;
  reference: string;
  ref: string;
  date: string;
  items: number;
  name: string;
  image: string | null;
  total: string;
  status: "pending" | "paid" | "failed" | "shipped" | "delivered" | "cancelled";
};

export const ORDER_FILTERS = ["all", "pending", "paid", "shipped", "delivered", "cancelled"] as const;
export type OrderFilter = (typeof ORDER_FILTERS)[number];

export const filterOrders = (orders: OrderRow[], filter: OrderFilter) => (filter === "all" ? orders : orders.filter((o) => o.status === filter));

/** The orders for one status, as rows inside the profile card. */
export function OrdersPanel({ orders, filter }: { orders: OrderRow[]; filter: OrderFilter }) {
  const shown = filterOrders(orders, filter);

  if (shown.length === 0) {
    return (
      <Link
        href="/shop"
        className="flex min-h-[200px] flex-col items-center justify-center gap-4 rounded-[12px] bg-cloud p-6 text-center transition hover:bg-hairline-soft"
      >
        <Plus size={28} />
        <span className="text-fs-16 font-medium">{filter === "all" ? "Start Shopping" : `No ${filter} orders`}</span>
      </Link>
    );
  }
  return (
    <ul className="-mx-4 divide-y divide-hairline-soft md:-mx-6">
      {shown.map((o) => (
        <li key={o.id}>
          <Link
            href={`/account/orders/${o.reference}`}
            className="flex items-center justify-between gap-4 px-4 py-4 transition hover:bg-cloud md:px-6"
          >
            <div className="flex min-w-0 items-center gap-4">
              <FramedImage src={o.image} label={o.name} sizes="64px" className="size-14 shrink-0 rounded-[6px] md:size-16" />
              <div className="flex h-14 min-w-0 flex-col justify-center gap-0.5 md:h-16">
                <p className="truncate text-fs-16 font-medium">{o.name}</p>
                <p className="truncate text-fs-14 text-mute">
                  {o.ref} · {o.date}
                  {o.items > 1 && ` · ${o.items} items`}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <p className="text-fs-16 font-medium">{o.total}</p>
              <StatusPill status={o.status} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
