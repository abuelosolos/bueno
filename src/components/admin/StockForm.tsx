"use client";

import { useActionState, useState } from "react";
import { adjustStock, type StockState } from "@/app/admin/inventory/actions";
import { Button } from "@/components/ui/Button";
import { ADMIN_REASONS, MAX_STOCK, REASON_DIRECTION, REASON_LABEL } from "@/lib/stock";

type Reason = (typeof ADMIN_REASONS)[number];

const input = "h-11 rounded-pill md:h-10 border border-hairline bg-white px-3 text-fs-14 outline-none focus:border-ink";
const step = "grid size-11 shrink-0 place-items-center rounded-pill border border-hairline bg-white text-fs-16 transition hover:border-ink disabled:opacity-40 md:size-10";

/**
 * Stepper + reason + Apply. The reason sets the direction (restock/return add, damaged removes); only a
 * correction lets the number go negative. Changes are deltas, so they never overwrite a sale made meanwhile.
 */
export function StockForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<StockState, FormData>(adjustStock.bind(null, id), {});
  const [reason, setReason] = useState<Reason>("restock");
  const [qty, setQty] = useState(1);

  const dir = REASON_DIRECTION[reason];
  const min = dir === "either" ? -MAX_STOCK : 1;
  const sign = dir === "either" ? (qty < 0 ? "-" : "+") : dir;
  const amount = Math.abs(qty);

  // 0 isn't a change: hop over it when a correction crosses zero.
  const bump = (by: 1 | -1) =>
    setQty((q) => {
      let n = q + by;
      if (n === 0) n = by;
      return Math.min(MAX_STOCK, Math.max(min, n));
    });

  return (
    <form
      action={action}
      key={state.ok ? "done" : "idle"}
      className="grid grid-cols-[auto_1fr] items-center gap-2 md:flex md:flex-wrap"
    >
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => bump(-1)} disabled={pending || qty <= min} aria-label="Decrease amount" className={step}>−</button>
        <input
          value={qty}
          onChange={(e) => {
            const n = Number.parseInt(e.target.value, 10);
            if (Number.isNaN(n)) return;
            setQty(Math.min(MAX_STOCK, Math.max(min, n)) || 1);
          }}
          inputMode="numeric"
          aria-label={`Amount (${sign === "+" ? "adds" : "removes"})`}
          className={`${input} w-16 text-center tabular-nums`}
        />
        <button type="button" onClick={() => bump(1)} disabled={pending || qty >= MAX_STOCK} aria-label="Increase amount" className={step}>+</button>
      </div>
      <select
        value={reason}
        onChange={(e) => {
          const r = e.target.value as Reason;
          setReason(r);
          if (REASON_DIRECTION[r] !== "either") setQty((q) => Math.abs(q));
        }}
        aria-label="Reason"
        className={`${input} w-full md:w-auto`}
      >
        {ADMIN_REASONS.map((r) => (
          <option key={r} value={r}>{REASON_LABEL[r]}</option>
        ))}
      </select>
      <input type="hidden" name="reason" value={reason} />
      <input type="hidden" name="sign" value={sign} />
      <input type="hidden" name="amount" value={amount} />
      <Button type="submit" size="sm" className="col-span-2 w-full md:w-auto" disabled={pending}>Apply</Button>
      <span className="col-span-2 text-fs-14 text-mute md:basis-full">{sign === "+" ? "Adds" : "Removes"} {amount}</span>
      {state.error && <span role="alert" className="col-span-2 basis-full text-fs-12 font-medium text-sale">{state.error}</span>}
      {state.ok && <span role="status" className="col-span-2 basis-full text-fs-14 text-mute">Stock is now {state.stock}.</span>}
    </form>
  );
}
