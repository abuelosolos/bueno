import { describe, expect, it } from "vitest";
import { EMPTY_FILTERS, buildFacets, pruneFilters } from "./filters";
import type { Category, Product } from "./types";

const cats = [
  { slug: "shoes", name: "Shoes", subcategories: [{ slug: "sneakers", name: "Sneakers" }] },
  { slug: "clothing", name: "Clothing", subcategories: [{ slug: "hoodies", name: "Hoodies" }] },
] as unknown as Category[];
const prod = (category: string, subcategory: string, sizes: string[]) =>
  ({ category, subcategory, sizes, gender: "men", colors: [{ name: category, hex: "#000" }] }) as unknown as Product;
const products = [prod("shoes", "sneakers", ["42", "43"]), prod("clothing", "hoodies", ["M", "L"])];
const f = (p: object) => ({ ...EMPTY_FILTERS, ...p });

describe("buildFacets", () => {
  it("shows everything with no selection", () => {
    const x = buildFacets(products, cats, EMPTY_FILTERS);
    expect(x.sizes).toEqual(["42", "43", "M", "L"]);
    expect(x.types.map((t) => t.slug)).toEqual(["sneakers", "hoodies"]);
  });
  it("narrows to shoes only", () => {
    const x = buildFacets(products, cats, f({ categories: ["shoes"] }));
    expect(x.sizes).toEqual(["42", "43"]);
    expect(x.types.map((t) => t.slug)).toEqual(["sneakers"]);
    expect(x.categories).toHaveLength(2);
  });
  it("adds clothing when also selected", () => {
    const x = buildFacets(products, cats, f({ categories: ["shoes", "clothing"] }));
    expect(x.sizes).toEqual(["42", "43", "M", "L"]);
  });
});

describe("pruneFilters", () => {
  it("drops selections no longer offered", () => {
    const out = pruneFilters(products, cats, f({ categories: ["clothing"], sizes: ["42", "M"], types: ["sneakers"], colors: ["shoes"] }));
    expect(out.sizes).toEqual(["M"]);
    expect(out.types).toEqual([]);
    expect(out.colors).toEqual([]);
  });
});
