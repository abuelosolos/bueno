import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, EmptyState, FilterTabs, Notice, PageHeader } from "@/components/admin/ui/layout";
import { Stars } from "@/components/reviews/Stars";
import { hasDb } from "@/db";
import { countPendingReviews, listReviews } from "@/lib/reviews";
import { requireAdmin } from "@/lib/session";
import { timeAgo } from "@/lib/time-ago";
import { approveReview, deleteReview } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  await requireAdmin("/admin/reviews");
  const { s } = await searchParams;
  const status = s === "approved" ? "approved" : "pending";
  const [rows, pending] = hasDb() ? await Promise.all([listReviews(status), countPendingReviews()]) : [[], 0];

  return (
    <>
      <PageHeader title="Reviews" description="Customers can review products from delivered orders. Approve a review to show it on the product page, or delete it." />
      {!hasDb() && <Notice>Set DATABASE_URL to moderate reviews.</Notice>}
      <div className="mb-6">
        <FilterTabs
          tabs={[
            { label: "Pending", href: "/admin/reviews", active: status === "pending", count: pending },
            { label: "Approved", href: "/admin/reviews?s=approved", active: status === "approved" },
          ]}
        />
      </div>
      {rows.length === 0 ? (
        <Card>
          <EmptyState title={status === "pending" ? "No reviews waiting" : "No approved reviews yet"} body="New reviews appear here after customers submit them." />
        </Card>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="rounded-[12px] border border-hairline-soft bg-white p-4 md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium">{r.userName}</p>
                  <p className="truncate text-fs-14 text-mute">{r.userEmail}</p>
                </div>
                <Stars rating={r.rating} />
              </div>
              <p className="mt-3 text-fs-16 text-ash">{r.body}</p>
              <p className="mt-2 text-fs-14 text-mute">
                <Link href={`/product/${r.productSlug}`} className="underline underline-offset-4">{r.productName}</Link> · {timeAgo(r.createdAt)}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {r.status === "pending" && (
                  <ActionForm action={approveReview.bind(null, r.id)} submit="Approve" variant="primary" className="flex" />
                )}
                <ActionForm action={deleteReview.bind(null, r.id)} submit="Delete" confirmText="Delete this review?" className="flex" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
