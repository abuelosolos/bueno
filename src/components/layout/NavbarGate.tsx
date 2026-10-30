"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { hidesSiteChrome } from "@/lib/chrome";
import { rememberPath } from "@/lib/return-path";

/** Sign-in and sign-up are standalone pages: no navbar. Also records the last storefront page for the post-sign-in return. */
export function NavbarGate() {
  const pathname = usePathname();
  const bare = hidesSiteChrome(pathname);
  useEffect(() => {
    if (!bare) rememberPath(pathname + window.location.search);
  }, [pathname, bare]);
  if (bare) return null;
  return <Navbar />;
}
