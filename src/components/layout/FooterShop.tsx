import Image from "next/image";
import Link from "next/link";
import { unsplash } from "@/lib/images";

const SHOP = [
  { label: "New & Featured", href: "/shop", photo: "/xbk-court-sneaker-black.jpg" },
  { label: "Men", href: "/men", photo: "/xbk-knit-cardigan-olive.jpeg" },
  { label: "Women", href: "/women", photo: "/xbk-striped-cardigan-black-cream.jpeg" },
  { label: "Shoes", href: "/footwear", photo: "/xbk-work-boot-black.jpeg" },
  { label: "Clothing", href: "/clothing", photo: "/xbk-hoodie-black.jpeg" },
  { label: "Accessories", href: "/accessories", photo: "/xbk-dad-cap-black.jpg" },
  { label: "Sale", href: "/sale", photo: "/xbk-puffer-jacket-off-white.jpg" },
] as const;

/** Small photo row of the shop links, shown above the footer's connect block. */
export function FooterShop() {
  return (
    <section aria-label="More to shop" className="mx-auto mt-16 max-w-[1440px] px-4 pb-10 md:px-8 lg:px-12">
      <h2 className="mb-3 text-center lg:hidden text-fs-24 font-medium leading-tight text-ink">More to shop</h2>
      <ul className="flex flex-wrap justify-center gap-x-1 gap-y-3">
        {SHOP.map((s) => (
          <li key={s.label} className="w-[76px] text-center">
            <Link href={s.href} className="group flex flex-col items-center">
              <div className="relative size-12 overflow-hidden rounded-[8px] bg-cloud">
                <Image
                  src={unsplash(s.photo, 128)}
                  alt=""
                  fill
                  sizes="48px"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </div>
              <span className="mt-2 block text-center text-fs-14 font-medium text-mute transition group-hover:text-ink">{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
