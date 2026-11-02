"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { assignProductsToSubcategory } from "@/app/admin/categories/actions";
import { Pill } from "@/components/account/StatusPill";
import { Button } from "@/components/ui/Button";
import { formatNaira } from "@/lib/utils";

export type PickProduct = { id: string; name: string; subtitle: string; image?: string; priceKobo: number; stock: number; archived: boolean };

/** Checklist of products that have no sub-category yet; adds the ticked ones to `sub`. */
export function AssignProductsForm({ category, sub, subName, products }: { category: string; sub: string; subName: string; products: PickProduct[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const all = picked.size === products.length;

  const toggle = (id: string) =>
    setPicked((cur) => {
      const next = new Set(cur);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  function submit() {
    setError(undefined);
    start(async () => {
      const res = await assignProductsToSubcategory(category, sub, [...picked]);
      if (res.error) setError(res.error);
      else router.push(`/admin/categories?added=${res.added ?? 0}&to=${encodeURIComponent(subName)}`);
    });
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-3 text-fs-14 font-medium">
          <input type="checkbox" checked={all} onChange={() => setPicked(all ? new Set() : new Set(products.map((p) => p.id)))} className="size-5 accent-ink" />
          Select all ({products.length})
        </label>
        <span className="text-fs-14 text-mute" aria-live="polite">{picked.size} selected</span>
      </div>
      <ul className="divide-y divide-hairline-soft rounded-xl border border-hairline-soft bg-white">
        {products.map((p) => (
          <li key={p.id}>
            <label className="flex cursor-pointer items-center gap-3 p-3 hover:bg-cloud/60">
              <input type="checkbox" checked={picked.has(p.id)} onChange={() => toggle(p.id)} className="size-5 shrink-0 accent-ink" />
              <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-cloud">
                {p.image && <Image src={p.image} alt="" fill sizes="48px" className="object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-fs-14 font-medium">{p.name}</span>
                <span className="block truncate text-fs-12 text-mute">{p.subtitle}</span>
              </span>
              {p.archived && <Pill tone="neutral">Archived</Pill>}
              <span className="hidden text-fs-14 text-mute sm:block">{p.stock} in stock</span>
              <span className="text-fs-14 font-medium">{formatNaira(p.priceKobo)}</span>
            </label>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-3 text-fs-14 font-medium text-sale">{error}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" disabled={pending || picked.size === 0} onClick={submit}>
          {pending ? "Adding…" : picked.size > 0 ? `Add ${picked.size} ${picked.size === 1 ? "product" : "products"} to ${subName}` : "Select products"}
        </Button>
        <Link href="/admin/categories" className="inline-flex h-11 items-center px-4 text-fs-14 font-medium text-mute hover:text-ink md:h-9">Cancel</Link>
      </div>
    </div>
  );
}
