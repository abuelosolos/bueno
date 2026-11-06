import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Inter, Poppins } from "next/font/google";
import { BackToTop } from "@/components/layout/BackToTop";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SavedSync } from "@/components/saved/SavedSync";
import { ReviewPrompt } from "@/components/reviews/ReviewPrompt";
import { FooterGate } from "@/components/layout/FooterGate";
import { NavbarGate } from "@/components/layout/NavbarGate";
import { siteUrl } from "@/lib/og-image";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const bebas = Bebas_Neue({ subsets: ["latin"], weight: "400", variable: "--font-bebas", display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-poppins", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Bueno", template: "%s | Bueno" },
  description: "Bueno — footwear, clothing and accessories built to move.",
  // Absolute base for og:image and other metadata URLs; the preview image is app/opengraph-image.jpg.
  metadataBase: siteUrl(),
  openGraph: {
    type: "website",
    siteName: "Bueno",
    title: "Bueno",
    description: "Footwear, clothing and accessories built to move.",
    locale: "en_NG",
  },
  twitter: { card: "summary_large_image" },
};

// viewport-fit=cover lets the admin bottom bar and save bars use env(safe-area-inset-bottom) on iPhones
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${bebas.variable} ${poppins.variable}`}>
      <body className="min-h-dvh">
        <NavbarGate />
        <main>{children}</main>
        <FooterGate />
        <CartDrawer />
        <ReviewPrompt />
        <SavedSync />
        <BackToTop />
      </body>
    </html>
  );
}
