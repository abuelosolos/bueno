# Bueno styling map

Where the styling lives and which file to edit for a given change. Paths are relative to the repo root. The design rules themselves (what is allowed, and why) are in `DESIGN.md` and the **Design** rule in `CLAUDE.md`; this file is the "where do I change it" index.

Styling is **Tailwind CSS v4 utility classes written inline in components**. There is no `tailwind.config.*`: tokens are declared in CSS with `@theme`. Only a few things need real CSS (`src/app/globals.css`).

---

## 1. Global styles and tokens — `src/app/globals.css`

| What | Where in the file | Change it to… |
|---|---|---|
| Colour tokens (`ink`, `canvas`, `cloud`, `charcoal`, `ash`, `mute`, `stone`, `hairline`, `hairline-soft`, `sale`, `success`, `star`) | `@theme { … }` | Recolour the whole site. They become classes like `bg-ink`, `text-mute`, `border-hairline`. |
| Radii `--radius-pill` (30px), `--radius-field` (24px) | `@theme` | Become `rounded-pill`, `rounded-field`. |
| Font families `--font-sans` / `--font-display` / `--font-brand` | `@theme inline` | Map to Inter, Bebas Neue and Poppins. The fonts themselves are loaded in `src/app/layout.tsx`. |
| Responsive type scale `text-fs-32/24/20/16/14/13/12` | `@theme inline` + `:root` `--fs-*` and the two `@media` blocks (640px, 1024px) | Change one number to resize that step on phone, tablet or desktop. Use `text-fs-*` instead of `text-sm`/`text-lg`. |
| iOS no-zoom rule (inputs are 16px below 1024px) | `@media (max-width: 1023px)` | Leave alone unless you accept focus-zoom on iPhones. |
| Body background, text colour, font, text selection | `@layer base` | Page-wide defaults. |
| `.display-campaign` (96px uppercase hero headline) | `@layer utilities` | Hero lockups only. |
| `.raised-dark`, `.raised-light`, `.raised-noglow` (filled button lighting) | `@layer utilities` | Button depth, hover and active shadows. |
| `.scrollbar-none` | `@layer utilities` | Hide scrollbars on scroll rows. |
| Reduced-motion override | `@media (prefers-reduced-motion)` | Kills animation for users who ask. |
| `dialog.sheet` slide-up animation | `@keyframes sheet-up` | Used by the admin bottom sheet. |
| Hide footer on phones in Account > Settings | `body[data-hide-footer-mobile]` | The attribute is set by `AccountTabs`. |
| Size slider (`.size-slider`, track, thumb, fill) | End of the file | Styles `SizeSlider.tsx`. `--fill` is set inline by the component. |

Related:
- **Fonts and `<html>`/`<body>` classes:** `src/app/layout.tsx`.
- **Easing curve and motion:** `src/lib/motion.ts` (`EASE`). The fade-and-rise on scroll is `src/components/motion/Reveal.tsx`.
- **Class merging helper `cn()`:** `src/lib/utils.ts`.
- **Product colour swatches:** `src/lib/colors.ts`.
- **Favicon / logos:** `src/app/icon.png`, `public/XBKWordmark.png`, `public/logo.svg`; rendered by `src/components/brand/Logo.tsx`.

---

## 2. Shared UI primitives — `src/components/ui/`

Change one of these and it changes everywhere it is used.

| File | Controls |
|---|---|
| `Button.tsx` | **All buttons and button-links.** `base`, `variants` (`primary`, `secondary`, `outline`, `ghost`) and `sizes` (`sm`, `md`, `lg`) are plain class strings at the top of the file. |
| `Field.tsx` | **Text inputs.** `fieldClass` and `fieldCompactClass` (height, radius, border, focus ring, invalid state), the label, the error bubble (red text, small arrow) and the password show/hide button. |
| `PhoneField.tsx`, `NigeriaFlag.tsx` | Nigerian `+234` phone input. |
| `SelectField.tsx` | Select dropdowns. |
| `Disclosure.tsx` | Accordions and expanders. |

Other shared pieces:
- `src/components/account/StatusPill.tsx` — `Pill` and `StatusPill`: the `TONES` map (green only for paid/shipped, red only for failed) and `STATUS_TONE` (status → tone). Used in the account **and** admin.
- `src/components/product/FramedImage.tsx` — image frame: `bg-cloud`, `mix-blend-multiply`, hover zoom, watermark.
- `src/components/reviews/Stars.tsx` — the only place star gold (`--color-star`) is used.
- `src/components/brand/ProviderIcons.tsx` — Google and Paystack marks (the only third-party marks allowed).

---

## 3. Site chrome (every storefront page) — `src/components/layout/`

| File | Controls |
|---|---|
| `Navbar.tsx` (+ `NavbarGate.tsx`) | Top bar, account/cart/search icons, hover mega-menu. The nav links are data in `src/lib/nav.ts`. |
| `MobileMenu.tsx`, `MobileSearch.tsx` | Phone menu and search. |
| `SearchOverlay.tsx`, `search-parts.tsx` | Desktop search overlay. |
| `Footer.tsx` (+ `FooterGate.tsx`), `NewsletterForm.tsx` | Footer columns, links, newsletter signup. |
| `BackToTop.tsx` | Floating back-to-top button. |
| `src/lib/chrome.ts` | **Which routes hide the navbar and footer** (auth pages and everything under `/admin`). Add a path here for a "bare" page. |

The cart drawer is `src/components/cart/CartDrawer.tsx`. The root layout (`src/app/layout.tsx`) mounts the chrome, the drawer, `ReviewPrompt` and `BackToTop` on every page.

---

## 4. Route → where its styling lives

Each route's `page.tsx` is under `src/app/`; the visual code is mostly in the component folders it imports.

| URL | Page file | Main styling files |
|---|---|---|
| `/` (home) | `app/page.tsx` | `components/home/Hero.tsx` (full-screen hero, gradient, `display-campaign`), `home/CategoryRail.tsx`, `home/ProductRow.tsx`, `motion/Reveal.tsx` |
| `/[hub]` (collection hubs, e.g. a category landing page) | `app/[hub]/page.tsx` | `components/hub/HubHero.tsx`, `hub/HubTiles.tsx`, `home/ProductRow.tsx`; hub definitions in `src/lib/collections.ts` |
| `/shop` | `app/shop/page.tsx` | `components/shop/ShopClient.tsx` (grid and toolbar), `shop/FilterPanel.tsx`, `product/ProductCard.tsx` |
| `/product/[slug]` | `app/product/[slug]/page.tsx` | `components/product/ProductView.tsx` (gallery, colour/size picker, add to cart), `product/SizeSlider.tsx` (+ `.size-slider` in `globals.css`), `product/FramedImage.tsx`, `reviews/ReviewsSection.tsx`, `reviews/ReviewCard.tsx`, `reviews/Stars.tsx`, `home/ProductRow.tsx` (related) |
| Product card (everywhere) | — | `components/product/ProductCard.tsx` |
| `/cart` | `app/cart/page.tsx` | `components/cart/CartView.tsx`, `cart/CartLines.tsx`, `checkout/CartOrderDialog.tsx` |
| `/checkout` | `app/checkout/page.tsx` | `components/checkout/CheckoutForm.tsx` |
| `/checkout/success` | `app/checkout/success/page.tsx` | `components/checkout/OrderResultDialog.tsx`, `checkout/SmallScreenRedirect.tsx` |
| `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password` | `app/(auth)/*/page.tsx` | `components/auth/AuthShell.tsx` (400px centred column), `auth/AuthHeader.tsx`, `auth/AuthForm.tsx`, `auth/PasswordResetForm.tsx`; no navbar/footer (see `lib/chrome.ts`) |
| `/account` | `app/account/page.tsx`, `app/account/layout.tsx` | `components/account/AccountTabs.tsx`, `OrdersPanel.tsx`, `AddressesSection.tsx`, `SettingsPanel.tsx`, `SecuritySection.tsx`, `ScrollRow.tsx` |
| `/account/orders/[reference]` | `app/account/orders/[reference]/page.tsx` | Styled inline in the page, plus `StatusPill.tsx` and `FramedImage.tsx` |
| Review prompt popup | — | `components/reviews/ReviewPrompt.tsx` |
| `/unsubscribe` | `app/unsubscribe/page.tsx` | Styled inline in the page |
| 404 | `app/not-found.tsx` | Styled inline |

### Admin (`/admin/*`)

The admin is a separate shell with a grey `bg-cloud` page and white panels.

| What | File |
|---|---|
| Shell: sidebar + content grid, widths, spacing | `app/admin/layout.tsx` |
| Sidebar links and groups | `components/admin/AdminNav.tsx` |
| Phone bottom tab bar | `components/admin/AdminTabBar.tsx` |
| **Shared admin layout pieces** (page headers, panels, tables) | `components/admin/ui/layout.tsx` |
| Bottom sheet (slide-up on phones, modal on md+) | `components/admin/ui/BottomSheet.tsx` (+ `dialog.sheet` in `globals.css`) |
| Confirm dialog | `components/admin/ui/ConfirmDialog.tsx` |
| Sticky save bar | `components/admin/ui/StickyActionBar.tsx` |
| Edit/preview toggle | `components/admin/ui/EditPreviewToggle.tsx` |
| Forms | `components/admin/ProductForm.tsx`, `StockForm.tsx`, `BulkEditForm.tsx`, `CategoryFields.tsx`, `ShippingRatesForm.tsx`, `TemplateForm.tsx`, `BroadcastForm.tsx`, `OrderStatusForm.tsx`, `CancelOrderForm.tsx`, `ActionForm.tsx` |
| Row actions, select-all | `ProductRowActions.tsx`, `SelectAll.tsx`, `SelectScope.tsx` |

Admin pages (`app/admin/<name>/page.tsx`): `page.tsx` (dashboard), `products`, `products/new`, `products/[id]/edit`, `inventory`, `inventory/[id]`, `orders`, `orders/[id]`, `reviews`, `categories`, `shipping`, `emails`, `newsletter`, `users`. Most of their layout is inline classes in the page, built from `admin/ui/layout.tsx`, `StatusPill` and the forms above. **Every admin page and action must call `requireAdmin()` first** (`npm run check:guards`).

---

## 5. Quick recipes

- **Change the brand colours / ink / grey:** `@theme` in `globals.css`.
- **Change the font sizes site-wide:** the `--fs-*` variables in `globals.css`.
- **Change the font family:** the font imports in `src/app/layout.tsx`, then `--font-*` in `globals.css`.
- **Restyle every button:** `variants` and `sizes` in `components/ui/Button.tsx`; the 3D lighting is `.raised-*` in `globals.css`.
- **Restyle every input:** `fieldClass` in `components/ui/Field.tsx`.
- **Change the product card:** `components/product/ProductCard.tsx`; the image frame is `FramedImage.tsx`.
- **Change the page width / side padding:** pages use `mx-auto max-w-[1440px] px-4 lg:px-12`; search for `max-w-[1440px]` to find each one (the admin content column is `max-w-[1080px]` in `app/admin/layout.tsx`).
- **Hide the navbar/footer on a route:** `src/lib/chrome.ts`.
- **Change page animations:** `src/lib/motion.ts` (easing), `components/motion/Reveal.tsx` (scroll reveal); other animation is `motion/react` props inline in components.
- **Change an order-status colour:** `TONES` / `STATUS_TONE` in `components/account/StatusPill.tsx`.

## 6. Rules to keep when styling

(Full list in `CLAUDE.md` and `DESIGN.md`.)

- Colours are black, white and `#f5f5f5` only. Sale red is for prices, failed pills and field errors only. Star gold is for rating stars only. Success green is for paid/shipped pills only.
- Buttons are pill-shaped (30px). Cards are flat, with no shadows. Filled buttons use `raised-dark` / `raised-light`.
- Use the 8px spacing grid and the `text-fs-*` scale.
- Build forms with `Field` / `PhoneField`, not raw `<input>`.
- No third-party brand names or logos, except the Google and Paystack marks on their buttons.
