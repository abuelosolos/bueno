"use client";

import { useActionState, useRef, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { Button } from "@/components/ui/Button";

type CategoryState = { ok?: boolean; error?: string };

const ICONS = {
  save: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  delete: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3" />,
};

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {ICONS[name]}
    </svg>
  );
}

/** A small inline form around a server action that returns `{ ok?, error? }`. `confirmText` opens an in-app dialog first. */
export function ActionForm({
  action,
  submit,
  variant = "secondary",
  confirmText,
  className,
  icon,
  children,
}: {
  action: (prev: CategoryState, formData: FormData) => Promise<CategoryState>;
  submit: string;
  variant?: "primary" | "secondary";
  confirmText?: string;
  className?: string;
  /** Show an icon button instead of the text label (the label stays as its accessible name). */
  icon?: keyof typeof ICONS;
  children?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const formRef = useRef<HTMLFormElement>(null);
  const face = icon ? (pending ? "…" : <Icon name={icon} />) : pending ? "…" : submit;
  const btn = icon ? { "aria-label": submit, title: submit, className: "w-11 shrink-0 !px-0 md:w-9" } : {};
  return (
    <form ref={formRef} action={formAction} className={className ?? "flex flex-wrap items-center gap-2"}>
      {children}
      {confirmText ? (
        <ConfirmDialog
          title={confirmText}
          confirmLabel={submit}
          onConfirm={() => formRef.current?.requestSubmit()}
          trigger={(open) => (
            <Button type="button" size="sm" variant={variant} disabled={pending} onClick={open} {...btn}>{face}</Button>
          )}
        />
      ) : (
        <Button type="submit" size="sm" variant={variant} disabled={pending} {...btn}>{face}</Button>
      )}
      {state.error && <span role="alert" className="text-fs-12 font-medium text-sale">{state.error}</span>}
    </form>
  );
}
