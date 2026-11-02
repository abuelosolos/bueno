"use client";

import Link from "next/link";
import { Reorder, useDragControls } from "motion/react";
import { useEffect, useRef, useState, useTransition } from "react";
import { Pill } from "@/components/account/StatusPill";
import { ActionForm } from "@/components/admin/ActionForm";
import { deleteSubcategory, reorderSubcategories, updateSubcategory } from "@/app/admin/categories/actions";

export type SubItem = { slug: string; name: string; count: number; match?: boolean };

const input = "h-10 w-full min-w-0 rounded-pill border border-hairline bg-white px-4 text-fs-14 outline-none focus:border-ink";
function Row({ category, item, locked, onDrop }: { category: string; item: SubItem; locked: boolean; onDrop: () => void }) {
  const controls = useDragControls();
  const href = `/admin/categories/${category}/${item.slug}`;
  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDrop}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      whileDrag={{ scale: 1.01 }}
      className="relative grid grid-cols-[2.25rem_minmax(0,1fr)_2.75rem_2.75rem_2.75rem] items-center gap-2 rounded-xl bg-white md:grid-cols-[2.25rem_minmax(0,28rem)_2.25rem_6.5rem_2.25rem_2.25rem]"
    >
      <div className="flex items-center">
        {locked ? <span className="size-9" aria-hidden /> : <button
          type="button"
          aria-label={`Drag ${item.name} to reorder`}
          onPointerDown={(e) => controls.start(e)}
          className="grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-full text-mute hover:bg-cloud hover:text-ink active:cursor-grabbing"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
            <circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" />
            <circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" />
            <circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" />
          </svg>
        </button>}
      </div>
      <ActionForm action={updateSubcategory} submit="Save" icon="save" className="contents">
        <input type="hidden" name="category" value={category} />
        <input type="hidden" name="slug" value={item.slug} />
        <input name="name" defaultValue={item.name} aria-label={`${item.name} name`} className={`${input} ${item.match ? "border-ink font-medium" : ""}`} />
      </ActionForm>
      <span className="justify-self-center md:justify-self-start">
        <Pill tone={item.count > 0 ? "dark" : "neutral"}>
          <span className="max-md:hidden">{item.count > 0 ? `${item.count} ${item.count === 1 ? "product" : "products"}` : "No products"}</span>
          <Link href={href} aria-label={`${item.count} products. Add products to ${item.name}`} className="md:hidden">{item.count}</Link>
        </Pill>
      </span>
      <Link
        href={href}
        aria-label={`Add products to ${item.name}`}
        title={`Add products to ${item.name}`}
        className="grid size-9 place-items-center rounded-full bg-cloud text-ink transition hover:bg-hairline-soft max-md:hidden"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
      </Link>
      <ActionForm action={deleteSubcategory} submit="Delete" icon="delete" variant="secondary" className="contents" confirmText={`Delete ${item.name}?`}>
        <input type="hidden" name="category" value={category} />
        <input type="hidden" name="slug" value={item.slug} />
      </ActionForm>
    </Reorder.Item>
  );
}

/** Sub-categories of one category. Drag the grip to change the order shown in the shop. */
export function SubcategoryList({ category, items, locked = false }: { category: string; items: SubItem[]; locked?: boolean }) {
  const [list, setList] = useState(items);
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();
  const saved = useRef(items.map((i) => i.slug).join());
  const latest = useRef(list);
  latest.current = list;

  // server data changed (rename, add, delete): adopt it
  useEffect(() => {
    setList(items);
    saved.current = items.map((i) => i.slug).join();
  }, [items]);

  function persist(next: SubItem[]) {
    if (locked) return;
    const key = next.map((i) => i.slug).join();
    if (key === saved.current) return;
    const before = saved.current;
    setError(undefined);
    startTransition(async () => {
      const res = await reorderSubcategories(category, next.map((i) => i.slug));
      if (res.error) {
        setError(res.error);
        setList((cur) => before.split(",").map((s) => cur.find((i) => i.slug === s)).filter((i): i is SubItem => Boolean(i)));
      } else {
        saved.current = key;
      }
    });
  }

  return (
    <div>
      <Reorder.Group axis="y" values={list} onReorder={setList} className="space-y-3">
        {list.map((item) => (
          <Row key={item.slug} category={category} item={item} locked={locked} onDrop={() => persist(latest.current)} />
        ))}
      </Reorder.Group>
      {error && <p role="alert" className="mt-2 text-fs-12 font-medium text-sale">{error}</p>}
    </div>
  );
}
