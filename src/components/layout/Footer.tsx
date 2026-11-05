import Link from "next/link";
import { SnapchatIcon, TiktokIcon, WhatsappIcon, XIcon } from "@/components/brand/SocialIcons";
import { FooterShop } from "@/components/layout/FooterShop";
import { NewsletterForm } from "@/components/layout/NewsletterForm";

const COLUMNS = [
  { title: "Help", links: [["Order Status", "/account"], ["Shipping & Delivery", "/shop"], ["Returns", "/shop"], ["Contact Us", "/shop"]] },
  { title: "Company", links: [["About Bueno", "/"], ["Careers", "/"], ["Sustainability", "/"]] },
  { title: "Account", links: [["Sign In", "/sign-in"], ["Join Us", "/sign-up"], ["Your Bag", "/cart"]] },
] as const;

// TODO: replace the "#" placeholders with Bueno's real profile / chat links
const SOCIALS = [
  { label: "Snapchat", href: "#", Icon: SnapchatIcon },
  { label: "TikTok", href: "#", Icon: TiktokIcon },
  { label: "WhatsApp", href: "#", Icon: WhatsappIcon },
  { label: "X", href: "#", Icon: XIcon },
] as const;

const LEGAL = [["Terms of Sale", "/"], ["Terms of Use", "/"], ["Privacy Policy", "/"]] as const;

function LinkList({ links, className }: { links: (typeof COLUMNS)[number]["links"]; className?: string }) {
  return (
    <ul className={className}>
      {links.map(([label, href]) => (
        <li key={label}>
          <Link href={href} className="text-fs-14 font-medium text-mute transition hover:text-ink">
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Connect() {
  return (
    <section aria-label="Connect with Bueno" className="border-hairline-soft md:mt-2 md:border-t">
    <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-6 px-4 py-6 text-center md:items-start md:px-8 md:text-left lg:flex-row lg:items-center lg:gap-8 lg:px-12">
      <div className="flex flex-col items-center gap-1 md:items-start">
        <h2 className="text-fs-24 font-medium leading-tight text-ink md:hidden">Reach out to us</h2>
        <p className="text-fs-14 text-mute">Questions, collabs or just saying hi? Find us on social.</p>
      </div>
      <ul className="flex justify-center gap-6 md:justify-start">
        {SOCIALS.map(({ label, href, Icon }) => (
          <li key={label}>
            <a href={href} aria-label={label} target="_blank" rel="noopener noreferrer" className="block text-mute transition hover:text-ink">
              <Icon />
            </a>
          </li>
        ))}
      </ul>
    </div>
    </section>
  );
}

export function Footer() {
  return (
    <>
    <div className="mt-16 md:hidden">
      <Connect />
    </div>
    <FooterShop />
    <footer className="flex flex-col border-hairline bg-white text-ink md:border-t">
      {/* link columns and newsletter share one row on lg+; on tablet the newsletter sits above the columns */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 pb-10 pt-6 md:px-8 md:pb-4 lg:flex-row lg:items-start lg:justify-between lg:gap-8 lg:px-12 xl:gap-12">
        <NewsletterForm className="md:order-1 lg:order-2 lg:w-[340px] lg:shrink-0" />

        {/* each group is one row of links */}
        <div className="hidden space-y-2 md:order-2 md:block lg:order-1 lg:flex-1">
          {COLUMNS.map((col) => (
            <LinkList key={col.title} links={col.links} className="flex flex-wrap gap-x-6 gap-y-1" />
          ))}
        </div>
      </div>

      <div className="hidden md:block">
        <Connect />
      </div>

      <div className="border-t border-hairline-soft">
        <div className="mx-auto flex max-w-[1440px] flex-nowrap items-center justify-between gap-x-3 whitespace-nowrap px-4 py-4 text-fs-12 font-medium text-mute md:flex-wrap md:gap-x-5 md:gap-y-2 md:px-8 md:text-fs-14 lg:px-12">
          <span>© 2026 Bueno<span className="hidden sm:inline">. All Rights Reserved.</span></span>
          <ul className="flex gap-3 md:gap-5">
            {LEGAL.map(([label, href]) => (
              <li key={label}>
                <Link href={href} className="hover:text-ink">{label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
    </>
  );
}
