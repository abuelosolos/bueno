import type { Metadata } from "next";
import { CheckoutAddresses } from "@/components/checkout/CheckoutAddresses";
import { listAddresses } from "@/lib/addresses";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Delivery address" };
export const dynamic = "force-dynamic";

export default async function CheckoutAddressesPage({
  searchParams,
}: {
  searchParams: Promise<{ address?: string; edit?: string }>;
}) {
  const { address, edit } = await searchParams;
  const session = await requireUser("/checkout/addresses");
  const saved = await listAddresses(session.user.id).catch(() => []);
  return <CheckoutAddresses addresses={saved} selectedId={address} editId={edit} />;
}
