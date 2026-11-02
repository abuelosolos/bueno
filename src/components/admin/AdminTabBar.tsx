"use client";

import { ChartBar, DotsThree, Package, Receipt, Tag } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { useEffect, useState, type ComponentType } from "react";
import { SignOutLink } from "@/components/admin/SignOutLink";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

// same feel as the storefront menu: the panel pops from its corner, then rows fade in one by one
const list: Variants = { show: { transition: { staggerChildren: 0.04, delayChildren: 0.15 } } };
const row: Variants = {
  hidden: { opacity: 0, x: 16 },
  show: { opacity: 1, x: 0, transition: { duration: 0.28, ease: EASE } },
};
const rowClass = "flex h-11 w-full items-center justify-between rounded-xl px-3 text-left text-fs-14 transition hover:bg-cloud active:scale-[0.98]";

const TABS: { href: string; label: string; Icon: ComponentType<{ size?: number; weight?: "fill" | "regular"; "aria-hidden"?: boolean }> }[] = [
  { href: "/admin", label: "Dashboard", Icon: ChartBar },
  { href: "/admin/orders", label: "Orders", Icon: Receipt },
  { href: "/admin/products", label: "Products", Icon: Tag },
  { href: "/admin/inventory", label: "Inventory", Icon: Package },
];

const MORE = [
  { href: "/admin/revenue", label: "Revenue" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/shipping", label: "Shipping" },
  { href: "/admin/newsletter", label: "Newsletter" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/emails", label: "Emails" },
  { href: "/admin/users", label: "Users" },
  { href: "/", label: "Back to shop" },
];

/** Phone-only floating bottom navigation (rounded, with a shadow): four main sections plus a More sheet. Hidden from md up (the sidebar takes over). */
export function AdminTabBar() {
  const pathname = usePathname();
  const [more, setMore] = useState(false);
  const isActive = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));
  const moreActive = MORE.some((m) => m.href !== "/" && isActive(m.href));
  // Escape closes the menu
  useEffect(() => {
    if (!more) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMore(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [more]);
  const item = "flex h-11 items-center justify-center gap-2 rounded-pill text-fs-14 font-medium transition active:scale-95";
  // active tab: black pill with a white icon and its name; the others are icon-only
  const pill = (on: boolean) => cn(item, on ? "bg-ink px-4 text-white" : "w-11 text-mute hover:bg-cloud");

  return (
    <>
      <nav
        aria-label="Admin"
        className="fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-40 flex h-14 items-center justify-between rounded-[28px] border border-hairline-soft bg-white px-2 shadow-[0_8px_24px_rgba(0,0,0,0.14)] md:hidden"
      >
        {TABS.map(({ href, label, Icon }) => (
          <Link key={href} href={href} aria-label={label} aria-current={isActive(href) ? "page" : undefined} className={pill(isActive(href))}>
            <Icon size={24} weight={isActive(href) ? "fill" : "regular"} aria-hidden />
            {isActive(href) && <span>{label}</span>}
          </Link>
        ))}
        <button type="button" onClick={() => setMore(true)} aria-haspopup="dialog" aria-expanded={more} aria-label="More" className={pill(moreActive)}>
          <DotsThree size={24} weight={moreActive ? "fill" : "regular"} aria-hidden />
          {moreActive && <span>More</span>}
        </button>
      </nav>
      <AnimatePresence>
        {more && (
          <>
            <motion.div
              key="scrim"
              aria-hidden
              onClick={() => setMore(false)}
              className="fixed inset-0 z-[39] bg-ink/30 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.div
              key="panel"
              role="dialog"
              aria-label="More"
              className="fixed bottom-[calc(80px+env(safe-area-inset-bottom))] right-3 z-[41] max-h-[70dvh] w-1/2 min-w-[220px] max-w-xs origin-bottom-right overflow-y-auto rounded-[24px] bg-white p-3 text-ink shadow-[0_8px_24px_rgba(0,0,0,0.14)] md:hidden"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.18, ease: EASE } }}
              transition={{ duration: 0.3, ease: EASE }}
            >
              <motion.ul variants={list} initial="hidden" animate="show" className="space-y-1">
                {MORE.map((m) => (
                  <motion.li key={m.href} variants={row}>
                    <Link
                      href={m.href}
                      onClick={() => setMore(false)}
                      aria-current={isActive(m.href) && m.href !== "/" ? "page" : undefined}
                      className={cn(rowClass, isActive(m.href) && m.href !== "/" ? "bg-cloud font-medium" : "font-medium text-ink/70 hover:text-ink")}
                    >
                      {m.label}
                    </Link>
                  </motion.li>
                ))}
                <motion.li variants={row} className="mt-2 border-t border-hairline-soft pt-2">
                  <SignOutLink className={cn(rowClass, "font-medium text-ink/70 hover:text-ink")} />
                </motion.li>
              </motion.ul>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
