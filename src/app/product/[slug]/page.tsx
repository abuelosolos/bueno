import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductRow } from "@/components/home/ProductRow";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";
import { ProductView } from "@/components/product/ProductView";
import { getApprovedReviews } from "@/lib/reviews";
import { getAllProducts, getProductBySlug } from "@/lib/products";
import { formatNaira } from "@/lib/utils";

// Admin actions revalidate on change; this is the backstop for anything they miss.
export const revalidate = 300;

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product" };
  // Shown under the link preview (WhatsApp etc.); the image is ./opengraph-image.ts.
  const price = formatNaira(product.salePriceKobo ?? product.priceKobo);
  const description = clip(`${price} · ${product.description || product.subtitle}`, 200);
  return {
    title: product.name,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      type: "website",
      siteName: "Bueno",
      locale: "en_NG",
      url: `/product/${product.slug}`,
      title: product.name,
      description,
    },
    twitter: { card: "summary_large_image", title: product.name, description },
  };
}

function clip(text: string, max: number) {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`;
}

export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const reviews = await getApprovedReviews(product.id);
  const related = (await getAllProducts())
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 4);

  return (
    // bottom padding clears the fixed Add to Bag bar on phones; there is no footer here
    <div className="pb-28 lg:pb-20">
      <ProductView product={product} />
      <div className="mx-auto mt-12 max-w-[1440px] px-4 lg:mt-16 lg:px-12">
        <ReviewsSection reviews={reviews} />
      </div>
      {related.length > 0 && (
        <section className="mx-auto mt-12 max-w-[1440px] px-4 lg:mt-20 lg:px-12">
          <h2 className="mb-6 text-fs-24 font-medium">You Might Also Like</h2>
          <ProductRow products={related} columns={4} />
        </section>
      )}
    </div>
  );
}
