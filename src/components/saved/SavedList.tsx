"use client";

import Link from "next/link";
import { AnimatePresence } from "motion/react";
import { useEffect, useState } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import { ButtonLink } from "@/components/ui/Button";
import { authClient } from "@/lib/auth-client";
import type { Product } from "@/lib/types";
import { useSaved } from "@/store/saved";

/** The saved items page. The product list is fetched client-side (it is per person); the grid follows the store so unsaving removes a card at once. */
export function SavedList() {
  const ids = useSaved((s) => s.ids);
  const { data: session, isPending } = authClient.useSession();
  const [products, setProducts] = useState<Product[] | null>(null);
  const userId = session?.user.id ?? null;
  // ids we have no product for yet (just saved, or a deleted product): fetch again when this changes
  const missing = ids.filter((id) => !products?.some((p) => p.id === id)).join(",");

  useEffect(() => {
    if (isPending) return;
    let live = true;
    fetch(`/api/saved/products?ids=${encodeURIComponent(ids.join(","))}`)
      .then((r) => (r.ok ? r.json() : { products: [] }))
      .then((d: { products: Product[] }) => live && setProducts(d.products))
      .catch(() => live && setProducts([]));
    return () => {
      live = false;
    };
  }, [isPending, userId, missing]);

  const shown = (products ?? []).filter((p) => ids.includes(p.id));
  const loading = products === null;

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-16 pt-8 md:px-8 md:pt-12 lg:px-12">
      <h1 className="text-fs-32 font-medium">Saved</h1>
      {!isPending && !session && (
        <p className="mt-2 text-fs-14 text-mute">
          <Link href="/sign-in?next=/saved" className="font-medium text-ink">Sign in</Link> to keep your saved items on every device.
        </p>
      )}

      {loading ? (
        <div className="min-h-[40vh]" />
      ) : shown.length === 0 ? (
        <div className="flex min-h-[40vh] flex-col items-start justify-center gap-5">
          <p className="text-fs-16 text-mute">Nothing saved yet. Tap the heart on any product to keep it here.</p>
          <ButtonLink href="/shop">Shop All</ButtonLink>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-px lg:grid-cols-4">
          <AnimatePresence>
            {shown.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} showPrice reflow />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
