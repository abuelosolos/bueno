import type { Category, Gender, Product } from "./types";

export type PriceBucket = "all" | "u30" | "30-60" | "60-100" | "o100";
export type SortKey = "featured" | "price-asc" | "price-desc";

export const PRICE_BUCKETS: { id: PriceBucket; label: string; min: number; max: number }[] = [
  { id: "all", label: "All prices", min: 0, max: Infinity },
  { id: "u30", label: "Under ₦30,000", min: 0, max: 30_000_00 },
  { id: "30-60", label: "₦30,000 – ₦60,000", min: 30_000_00, max: 60_000_00 },
  { id: "60-100", label: "₦60,000 – ₦100,000", min: 60_000_00, max: 100_000_00 },
  { id: "o100", label: "Over ₦100,000", min: 100_000_00, max: Infinity },
];

export interface Filters {
  q: string;
  genders: Gender[];
  categories: string[];
  /** sub-category slugs */
  types: string[];
  sizes: string[];
  colors: string[];
  price: PriceBucket;
  saleOnly: boolean;
}

export const EMPTY_FILTERS: Filters = {
  q: "",
  genders: [],
  categories: [],
  types: [],
  sizes: [],
  colors: [],
  price: "all",
  saleOnly: false,
};

export const effectivePrice = (p: Product) => p.salePriceKobo ?? p.priceKobo;

export function applyFilters(products: Product[], f: Filters, sort: SortKey): Product[] {
  const bucket = PRICE_BUCKETS.find((b) => b.id === f.price)!;
  const words = f.q.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const out = products.filter((p) => {
    // "men"/"women" listings also include unisex pieces
    if (f.genders.length && !f.genders.includes(p.gender) && p.gender !== "unisex") return false;
    if (f.categories.length && !f.categories.includes(p.category)) return false;
    if (f.types.length && !f.types.includes(p.subcategory ?? "")) return false;
    if (f.sizes.length && !f.sizes.some((s) => p.sizes.includes(s))) return false;
    if (f.colors.length && !f.colors.some((c) => p.colors.some((pc) => pc.name === c))) return false;
    if (f.saleOnly && p.salePriceKobo === null) return false;
    const price = effectivePrice(p);
    if (price < bucket.min || price >= bucket.max) return false;
    if (words.length) {
      const hay = `${p.name} ${p.subtitle} ${p.category} ${p.subcategory ?? ""} ${p.gender} ${p.colors.map((c) => c.name).join(" ")}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });

  if (sort === "price-asc") out.sort((a, b) => effectivePrice(a) - effectivePrice(b));
  if (sort === "price-desc") out.sort((a, b) => effectivePrice(b) - effectivePrice(a));
  return out;
}

export const activeFilterCount = (f: Filters) =>
  f.genders.length +
  f.categories.length +
  f.types.length +
  f.sizes.length +
  f.colors.length +
  (f.price !== "all" ? 1 : 0) +
  (f.saleOnly ? 1 : 0);

export interface Facets {
  genders: Gender[];
  categories: { slug: string; name: string }[];
  types: { slug: string; name: string }[];
  sizes: string[];
  colors: { name: string; hex: string }[];
}

type Scope = Pick<Filters, "genders" | "categories" | "types">;

/** products matching only the gender / category / type picks (what the other facets are drawn from) */
export function scopeProducts(products: Product[], f: Partial<Scope>): Product[] {
  return products.filter((p) => {
    if (f.genders?.length && !f.genders.includes(p.gender) && p.gender !== "unisex") return false;
    if (f.categories?.length && !f.categories.includes(p.category)) return false;
    if (f.types?.length && !f.types.includes(p.subcategory ?? "")) return false;
    return true;
  });
}

/** Facets narrowed to the current selection: shoes picked → only shoe types, sizes and colours. */
export function buildFacets(products: Product[], categories: Category[], f: Scope): Facets {
  const byGender = scopeProducts(products, { genders: f.genders });
  const byCategory = scopeProducts(products, { genders: f.genders, categories: f.categories });
  const scoped = scopeProducts(products, f);
  const colors = new Map<string, string>();
  scoped.forEach((p) => p.colors.forEach((c) => colors.set(c.name, c.hex)));
  return {
    genders: [...new Set(products.map((p) => p.gender))],
    categories: categories.filter((c) => byGender.some((p) => p.category === c.slug)).map(({ slug, name }) => ({ slug, name })),
    // one entry per slug even if two categories share it
    types: [
      ...new Map(
        categories
          .filter((c) => !f.categories.length || f.categories.includes(c.slug))
          .flatMap((c) => c.subcategories.filter((s) => byCategory.some((p) => p.category === c.slug && p.subcategory === s.slug)))
          .map((s) => [s.slug, s]),
      ).values(),
    ],
    sizes: [...new Set(scoped.flatMap((p) => p.sizes))],
    colors: [...colors].map(([name, hex]) => ({ name, hex })),
  };
}

/** Drop picks that the narrowed facets no longer offer, so hidden filters can't empty the grid. */
export function pruneFilters(products: Product[], categories: Category[], f: Filters): Filters {
  const typeSlugs = new Set(buildFacets(products, categories, f).types.map((t) => t.slug));
  const types = f.types.filter((t) => typeSlugs.has(t));
  const next = { ...f, types };
  const facets = buildFacets(products, categories, next);
  const sizes = f.sizes.filter((s) => facets.sizes.includes(s));
  const colors = f.colors.filter((c) => facets.colors.some((fc) => fc.name === c));
  const same = types.length === f.types.length && sizes.length === f.sizes.length && colors.length === f.colors.length;
  return same ? f : { ...next, sizes, colors };
}
