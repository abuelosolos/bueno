const KEY = "xbk_prev";

/** Remembers the last storefront page so sign-in/sign-up can send people back to it. Session-only, a path never an address. */
export function rememberPath(path: string) {
  try {
    sessionStorage.setItem(KEY, path);
  } catch {}
}

export function lastPath(fallback = "/") {
  try {
    return sessionStorage.getItem(KEY) ?? fallback;
  } catch {
    return fallback;
  }
}
