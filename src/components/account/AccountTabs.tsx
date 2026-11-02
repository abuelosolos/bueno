"use client";

import {
  CaretLeft,
  CaretRight,
  CheckCircle,
  Clock,
  CreditCard,
  Heart,
  Receipt,
  SignOut,
  Truck,
  XCircle,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { filterOrders, ORDER_FILTERS, OrdersPanel, type OrderFilter, type OrderRow } from "@/components/account/OrdersPanel";
import { SETTINGS_ITEMS, SettingsContent } from "@/components/account/SettingsPanel";
import { Button } from "@/components/ui/Button";
import type { SavedAddress } from "@/lib/addresses";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

type IconType = ComponentType<{ size?: number; "aria-hidden"?: boolean }>;

const ORDER_META: Record<OrderFilter, { label: string; Icon: IconType }> = {
  all: { label: "All orders", Icon: Receipt },
  pending: { label: "Pending", Icon: Clock },
  paid: { label: "Paid", Icon: CreditCard },
  shipped: { label: "Shipped", Icon: Truck },
  delivered: { label: "Delivered", Icon: CheckCircle },
  cancelled: { label: "Cancelled", Icon: XCircle },
};

const item = (id: string) => SETTINGS_ITEMS.find((i) => i.id === id)!;
const GROUPS: { title: string; rows: { id: string; label: string; Icon: IconType }[] }[] = [
  { title: "Account details", rows: [item("account"), item("addresses")] },
  { title: "Preferences", rows: [item("communication"), item("linked")] },
  { title: "Orders", rows: [{ id: "orders", label: "Orders", Icon: Receipt }] },
  { title: "Security", rows: [item("privacy")] },
];
const SECTION_IDS = SETTINGS_ITEMS.map((i) => i.id);

/** Outlined rounded container for a group of rows, with its title above. */
function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      {title && <h2 className="px-1 text-fs-14 font-medium text-mute">{title}</h2>}
      <div className="overflow-hidden rounded-[16px] border border-hairline-soft bg-white">{children}</div>
    </section>
  );
}

/** A tappable row: icon, label, optional trailing text, caret. Rows in a group are divided by a hairline. */
function Row({ Icon, label, trailing, active, onClick }: { Icon: IconType; label: string; trailing?: ReactNode; active?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-current={active ? "true" : undefined}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-4 border-t border-hairline-soft px-4 py-4 text-left text-fs-16 transition-colors first:border-t-0 hover:bg-cloud",
        active && "bg-cloud font-medium",
      )}
    >
      <Icon size={24} aria-hidden />
      <span className="flex-1">{label}</span>
      {trailing != null && <span className="text-fs-14 text-mute">{trailing}</span>}
      <CaretRight size={16} className="text-mute" aria-hidden />
    </button>
  );
}

/** Profile hub: header, then grouped menu on the white page. Phones drill in; from lg the menu sits beside the content. */
export function AccountTabs({
  orders,
  user,
  addresses,
  initialTab,
  initialSection,
}: {
  orders: OrderRow[];
  user: { name: string; email: string; image: string | null; phone: string };
  addresses: SavedAddress[];
  initialTab?: string;
  initialSection?: string;
}) {
  const router = useRouter();
  const section = SECTION_IDS.includes(initialSection ?? "") ? initialSection! : null;
  const [active, setActive] = useState<string>(section ?? (initialTab === "settings" ? "account" : "orders"));
  const [filter, setFilter] = useState<OrderFilter | null>(null); // null: choosing a status
  const [open, setOpen] = useState(section !== null); // phones: showing the detail instead of the menu

  const inOrders = active === "orders";
  const initials = user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

  // Phones: the menu and settings screens are app-like, so the site footer is hidden there (see globals.css).
  useEffect(() => {
    if (open && inOrders) return;
    document.body.dataset.hideFooterMobile = "";
    return () => {
      delete document.body.dataset.hideFooterMobile;
    };
  }, [open, inOrders]);

  const signOut = async () => {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  const pick = (id: string) => {
    setActive(id);
    if (id === "orders") setFilter(null);
    setOpen(true);
  };
  const back = () => {
    if (inOrders && filter) setFilter(null);
    else setOpen(false);
  };
  const title = inOrders ? (filter ? ORDER_META[filter].label : "Orders") : item(active).label;
  const backLabel = inOrders && filter ? "Orders" : "Profile";

  return (
    <div>
      <header className={cn("items-center gap-4", open ? "hidden lg:flex" : "flex")}>
        <div aria-hidden className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-cloud text-fs-24 font-medium md:size-20">
          {/* eslint-disable-next-line @next/next/no-img-element -- plain img: Google avatar hosts aren't in remotePatterns */}
          {user.image ? <img src={user.image} alt="" className="size-full object-cover" /> : initials || "X"}
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-fs-24 font-medium leading-tight md:text-fs-32">{user.name}</h1>
          <p className="truncate text-fs-14 text-mute">{user.email}</p>
        </div>
      </header>

      <div className={cn("lg:mt-8 lg:grid lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:items-start lg:gap-12", !open && "mt-8")}>
        <nav aria-label="Profile" className={cn("space-y-6", open && "hidden lg:block lg:space-y-6")}>
          {GROUPS.map((g) => (
            <Group key={g.title} title={g.title}>
              {g.rows.map(({ id, label, Icon }) => (
                <Row
                  key={id}
                  Icon={Icon}
                  label={label}
                  active={active === id}
                  trailing={id === "orders" ? orders.length : undefined}
                  onClick={() => pick(id)}
                />
              ))}
            </Group>
          ))}
          <Link href="/saved" className="flex w-full items-center gap-4 border-b border-hairline-soft px-4 py-4 text-left text-fs-16 transition-colors hover:bg-cloud">
            <Heart size={24} aria-hidden />
            <span className="flex-1">Saved</span>
            <CaretRight size={16} className="text-mute" aria-hidden />
          </Link>
          <Button variant="outline" className="w-full" onClick={signOut}>
            <SignOut size={20} aria-hidden /> Sign Out
          </Button>
        </nav>

        <section aria-label={title} className={cn("min-w-0", !open && "hidden lg:block")}>
          <button type="button" onClick={back} className={cn("mb-4 inline-flex items-center gap-1 text-fs-14 text-mute transition hover:text-ink", !(inOrders && filter) && "lg:hidden")}>
            <CaretLeft size={16} aria-hidden /> {backLabel}
          </button>
          <h2 className="mb-4 px-1 text-fs-24 font-medium">{title}</h2>

          {inOrders && !filter ? (
            <div className="overflow-hidden rounded-[16px] border border-hairline-soft bg-white">
              {ORDER_FILTERS.map((f) => {
                const { label, Icon } = ORDER_META[f];
                return <Row key={f} Icon={Icon} label={label} trailing={filterOrders(orders, f).length} onClick={() => setFilter(f)} />;
              })}
            </div>
          ) : (
            <div className="rounded-[16px] border border-hairline-soft bg-white p-4 md:p-6">
              {inOrders ? (
                <OrdersPanel orders={orders} filter={filter!} />
              ) : (
                <div className="max-w-[480px]">
                  <SettingsContent id={active} user={user} addresses={addresses} />
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
