"use client";

import Link from "next/link";
import { useState } from "react";
import type { Category } from "@/lib/types";

/** Category + sub-category pickers; the sub-category list follows the chosen category. */
export function CategoryFields({
  categories,
  className,
  defaultCategory,
  defaultSubcategory = "",
}: {
  categories: Category[];
  className: string;
  defaultCategory?: string;
  defaultSubcategory?: string;
}) {
  const [slug, setSlug] = useState(defaultCategory ?? categories[0]?.slug ?? "");
  const subs = categories.find((c) => c.slug === slug)?.subcategories ?? [];

  const lab = "mb-1 block text-fs-14 text-mute";
  const catName = categories.find((c) => c.slug === slug)?.name ?? "this category";

  return (
    <>
      <label className="block">
        <span className={lab}>Category</span>
        <select name="category" required value={slug} onChange={(e) => setSlug(e.target.value)} className={className}>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className={lab}>Sub-category</span>
        {/* keyed on the category so a stale sub-category is never submitted with a different category */}
        <select key={slug} name="subcategory" defaultValue={slug === defaultCategory ? defaultSubcategory : ""} className={className}>
          <option value="">{subs.length ? "Choose a sub-category" : "No sub-category"}</option>
          {subs.map((s) => (
            <option key={s.slug} value={s.slug}>{s.name}</option>
          ))}
        </select>
        <span className="mt-1 block text-fs-12 text-mute">
          {subs.length > 0 ? (
            `${subs.length} ${subs.length === 1 ? "sub-category" : "sub-categories"} in ${catName}. Leave empty to add it later.`
          ) : (
            <>No sub-categories in {catName} yet. <Link href="/admin/categories" className="underline hover:text-ink">Add one in Categories</Link>.</>
          )}
        </span>
      </label>
    </>
  );
}
