import { Pill } from "@/components/account/StatusPill";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, EmptyState, Notice, PageHeader, Toolbar } from "@/components/admin/ui/layout";
import { hasDb } from "@/db";
import { getAllProducts, getCategories } from "@/lib/products";
import { requireAdmin } from "@/lib/session";
import { SubcategoryList } from "@/components/admin/SubcategoryList";
import { createCategory, createSubcategory, deleteCategory, updateCategory } from "./actions";

export const dynamic = "force-dynamic";

const input = "h-10 rounded-pill border border-hairline bg-white px-4 text-fs-14 outline-none focus:border-ink";
/** "1 product", "3 products"; pass the plural for irregular words. */
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const colHead = "text-fs-12 font-medium uppercase tracking-wide text-mute";

export default async function AdminCategoriesPage({ searchParams }: { searchParams: Promise<{ added?: string; to?: string; q?: string }> }) {
  await requireAdmin("/admin/categories");
  const { added, to, q: rawQ } = await searchParams;
  const q = (rawQ ?? "").trim().slice(0, 80);
  const [categories, products] = await Promise.all([getCategories(), getAllProducts({ includeArchived: true })]);
  if (!hasDb()) {
    return (
      <>
        <PageHeader title="Categories" />
        <Notice>Set DATABASE_URL to manage categories.</Notice>
      </>
    );
  }
  // one pass over the products instead of re-filtering the list for every row
  const perCategory = new Map<string, number>();
  const perSub = new Map<string, number>();
  for (const p of products) {
    perCategory.set(p.category, (perCategory.get(p.category) ?? 0) + 1);
    if (p.subcategory) perSub.set(`${p.category}/${p.subcategory}`, (perSub.get(`${p.category}/${p.subcategory}`) ?? 0) + 1);
  }
  const noType = new Map<string, number>();
  for (const p of products) if (!p.subcategory) noType.set(p.category, (noType.get(p.category) ?? 0) + 1);
  const productsIn = (cat: string) => perCategory.get(cat) ?? 0;
  const productsInSub = (cat: string, sub: string) => perSub.get(`${cat}/${sub}`) ?? 0;
  const subTotal = categories.reduce((n, c) => n + c.subcategories.length, 0);
  const summary = [
    { label: "Categories", value: categories.length },
    { label: "Sub-categories", value: subTotal },
    { label: "Products", value: products.length },
  ];

  // search: a matching category shows whole; otherwise only its matching sub-categories (list is then locked)
  const needle = q.toLowerCase();
  const hit = (name: string, slug: string) => name.toLowerCase().includes(needle) || slug.toLowerCase().includes(needle);
  const shown = categories
    .map((c) => {
      if (!needle || hit(c.name, c.slug)) return { c, subs: c.subcategories, partial: false, matched: new Set<string>() };
      const subs = c.subcategories.filter((s) => hit(s.name, s.slug));
      return { c, subs, partial: true, matched: new Set(subs.map((s) => s.slug)) };
    })
    .filter((x) => !x.partial || x.subs.length > 0);
  const matchCount = shown.reduce((n, x) => n + (x.partial ? x.subs.length : 1), 0);

  return (
    <>
      <PageHeader
        title="Categories"
        description="Slugs are fixed once created because they appear in storefront URLs. Drag sub-categories to change the order they show in the shop. A category can be deleted once no products or sub-categories use it."
      />

      {added && to && Number(added) > 0 && <Notice>{count(Number(added), "product")} added to {to}.</Notice>}

      <div className="mb-6 grid grid-cols-3 gap-4">
        {summary.map((x) => (
          <div key={x.label} className="rounded-xl border border-hairline-soft bg-white p-4">
            <p className="text-fs-14 text-mute">{x.label}</p>
            <p className="mt-1 text-fs-24 font-medium leading-tight">{x.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-6">
        <Toolbar
          action="/admin/categories"
          q={q}
          placeholder="Search categories and sub-categories"
          count={q ? count(matchCount, "match", "matches") : undefined}
        >
          {q && <a href="/admin/categories" className="text-fs-14 font-medium text-mute hover:text-ink">Clear</a>}
        </Toolbar>
      </div>

      {q && shown.length === 0 && (
        <Card>
          <EmptyState title={`No categories or sub-categories match “${q}”`} body="Try a different name or slug." action={<a href="/admin/categories" className="text-fs-14 font-medium underline">Clear search</a>} />
        </Card>
      )}

      <div className="space-y-6">
        {shown.map(({ c, subs, partial, matched }) => {
          const n = productsIn(c.slug);
          const blockers = [n > 0 && `move its ${count(n, "product")}`, c.subcategories.length > 0 && `delete its ${count(c.subcategories.length, "sub-category", "sub-categories")}`].filter(Boolean);
          return (
            <Card
              key={c.slug}
              title={c.name}
              hint={`/${c.slug} · ${count(c.subcategories.length, "sub-category", "sub-categories")} · ${count(n, "product")}`}
              actions={<Pill tone={n > 0 ? "dark" : "neutral"}>{n > 0 ? count(n, "product") : "No products"}</Pill>}
            >
              {n > 0 && (
                <p className="mb-4 flex flex-wrap gap-x-4 gap-y-1 text-fs-14 text-mute">
                  {c.subcategories.map((s) => (
                    <span key={s.slug}>{s.name} <span className="font-medium text-ink">{productsInSub(c.slug, s.slug)}</span></span>
                  ))}
                  {(noType.get(c.slug) ?? 0) > 0 && <span>No type <span className="font-medium text-ink">{noType.get(c.slug)}</span></span>}
                </p>
              )}
              <section aria-label={`${c.name} details`}>
                <p className={`${colHead} mb-2`}>Category details</p>
                <ActionForm action={updateCategory} submit="Save">
                  <input type="hidden" name="slug" value={c.slug} />
                  <input name="name" defaultValue={c.name} aria-label={`${c.name} name`} className={`${input} w-56 max-sm:w-full`} />
                </ActionForm>
              </section>

              <section aria-label={`${c.name} sub-categories`} className="mt-5 border-t border-hairline-soft pt-4">
                <p className={`${colHead} mb-3`}>
                  Sub-categories ({c.subcategories.length})
                  {partial && (
                    <span className="ml-2 normal-case tracking-normal">
                      · Showing {subs.length} of {c.subcategories.length} · <a href="/admin/categories" className="underline hover:text-ink">Show all</a>
                    </span>
                  )}
                </p>
                {c.subcategories.length === 0 ? (
                  <p className="rounded-xl bg-cloud px-4 py-3 text-fs-14 text-mute">
                    No sub-categories yet. Products in {c.name} have no type until you add one below.
                  </p>
                ) : (
                  <>
                    <SubcategoryList
                      category={c.slug}
                      items={subs.map((s) => ({ slug: s.slug, name: s.name, count: productsInSub(c.slug, s.slug), match: matched.has(s.slug) }))}
                      locked={partial}
                    />
                  </>
                )}
              </section>

              <section aria-label={`Add a sub-category to ${c.name}`} className="mt-5 border-t border-hairline-soft pt-4">
                <p className={`${colHead} mb-3`}>Add a sub-category</p>
                <ActionForm action={createSubcategory} submit="Add sub-category" variant="primary">
                  <input type="hidden" name="category" value={c.slug} />
                  <input name="name" placeholder="New sub-category" aria-label={`New sub-category in ${c.name}`} className={input} />
                  <input name="slug" placeholder="slug (optional)" aria-label="Slug" className={input} />
                </ActionForm>
              </section>

              <section aria-label={`Delete ${c.name}`} className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-hairline-soft pt-4">
                <p className="max-w-md text-fs-14 text-mute">
                  {blockers.length > 0 ? `To delete this category, first ${blockers.join(" and ")}.` : "Nothing uses this category, so it can be deleted."}
                </p>
                <ActionForm action={deleteCategory} submit="Delete category" confirmText={`Delete ${c.name}?`}>
                  <input type="hidden" name="slug" value={c.slug} />
                </ActionForm>
              </section>
            </Card>
          );
        })}

        <Card title="New category">
          <ActionForm action={createCategory} submit="Add category" variant="primary">
            <input name="name" placeholder="Name" aria-label="Category name" className={input} />
            <input name="slug" placeholder="slug (optional)" aria-label="Slug" className={input} />
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
