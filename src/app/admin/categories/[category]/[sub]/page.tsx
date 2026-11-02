import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { AssignProductsForm } from "@/components/admin/AssignProductsForm";
import { Card, EmptyState, PageHeader } from "@/components/admin/ui/layout";
import { getAllProducts, getCategories } from "@/lib/products";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AssignProductsPage({ params }: { params: Promise<{ category: string; sub: string }> }) {
  const { category, sub } = await params;
  await requireAdmin(`/admin/categories/${category}/${sub}`);
  const [categories, products] = await Promise.all([getCategories(), getAllProducts({ includeArchived: true })]);
  const cat = categories.find((c) => c.slug === category);
  const subcat = cat?.subcategories.find((s) => s.slug === sub);
  if (!cat || !subcat) notFound();
  const open = products.filter((p) => p.category === category && !p.subcategory);

  return (
    <>
      <PageHeader
        title={`Add products to ${subcat.name}`}
        back={{ href: "/admin/categories", label: "Categories" }}
        description={`Products in ${cat.name} that don't have a sub-category yet. Ticked products are added to ${subcat.name}.`}
      />
      <Card>
        {open.length === 0 ? (
          <EmptyState
            title={`Every product in ${cat.name} already has a sub-category.`}
            body="New products without one will show up here."
            action={<ButtonLink href="/admin/products/new" size="sm">New product</ButtonLink>}
          />
        ) : (
          <AssignProductsForm
            category={category}
            sub={sub}
            subName={subcat.name}
            products={open.map((p) => ({ id: p.id, name: p.name, subtitle: p.subtitle, image: p.images[0], priceKobo: p.salePriceKobo ?? p.priceKobo, stock: p.stock, archived: Boolean(p.archived) }))}
          />
        )}
      </Card>
    </>
  );
}
