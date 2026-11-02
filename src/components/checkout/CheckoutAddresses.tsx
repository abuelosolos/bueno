"use client";

import { PencilSimple } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AddressForm } from "@/components/account/AddressesSection";
import { Button, ButtonLink } from "@/components/ui/Button";
import type { SavedAddress } from "@/lib/addresses";
import { cn } from "@/lib/utils";
import { formatPhone } from "@/lib/validation";

/** Pick the delivery address for this order (radio list), add or edit one, then return to checkout. */
export function CheckoutAddresses({
  addresses,
  selectedId,
  editId,
}: {
  addresses: SavedAddress[];
  selectedId?: string;
  editId?: string;
}) {
  const router = useRouter();
  const fallback = addresses.find((a) => a.id === selectedId) ?? addresses.find((a) => a.isDefault) ?? addresses[0];
  const [chosen, setChosen] = useState<string | null>(fallback?.id ?? null);
  const [editing, setEditing] = useState<SavedAddress | "new" | null>(
    addresses.find((a) => a.id === editId) ?? null,
  );
  const current = addresses.some((a) => a.id === chosen) ? chosen : (fallback?.id ?? null);

  if (editing) {
    return (
      <div className="mx-auto max-w-[640px] space-y-6 px-4 pb-24 pt-10 lg:px-12">
        <h1 className="text-fs-32 font-medium">{editing === "new" ? "Add address" : "Edit address"}</h1>
        <AddressForm
          address={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onDone={(id) => {
            if (id) setChosen(id);
            setEditing(null);
            router.refresh();
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[640px] space-y-6 px-4 pb-24 pt-10 lg:px-12">
      <h1 className="text-fs-32 font-medium">Choose delivery address</h1>
      {addresses.length > 0 && (
        <ul role="radiogroup" aria-label="Delivery address" className="space-y-3">
          {addresses.map((a) => (
            <li
              key={a.id}
              className={cn(
                "flex items-start gap-4 rounded-field border p-4 transition-colors",
                current === a.id ? "border-ink" : "border-hairline",
              )}
            >
              <input
                type="radio"
                name="checkout-address"
                checked={current === a.id}
                onChange={() => setChosen(a.id)}
                aria-label={`Deliver to ${a.fullName}, ${a.address}`}
                className="mt-1 size-5 shrink-0 cursor-pointer accent-ink"
              />
              <div className="min-w-0 flex-1 text-fs-14">
                <p className="text-fs-16 font-medium">
                  {a.fullName}
                  {a.isDefault && <span className="ml-2 text-fs-12 font-normal text-mute">Default</span>}
                </p>
                <p className="text-mute">
                  {a.address}, {a.city}, {a.state}
                  {a.postalCode && ` ${a.postalCode}`}
                </p>
                <p className="text-mute">{formatPhone(a.phone)}</p>
              </div>
              <button
                type="button"
                aria-label={`Edit address for ${a.fullName}`}
                onClick={() => setEditing(a)}
                className="grid size-10 shrink-0 place-items-center rounded-full transition hover:bg-cloud"
              >
                <PencilSimple size={20} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button variant="outline" onClick={() => setEditing("new")}>Add new address</Button>
      <div className="flex gap-3 border-t border-hairline-soft pt-6">
        {current ? (
          <ButtonLink href={`/checkout?address=${current}`}>Save</ButtonLink>
        ) : (
          <ButtonLink href="/checkout" variant="secondary">Back to checkout</ButtonLink>
        )}
        {current && <ButtonLink href="/checkout" variant="secondary">Cancel</ButtonLink>}
      </div>
    </div>
  );
}
