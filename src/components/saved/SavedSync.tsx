"use client";

import { useEffect, useRef } from "react";
import { authClient } from "@/lib/auth-client";
import { useSaved } from "@/store/saved";

/** Mounted once. Merges the browser's saved items into the account at sign-in; clears them at sign-out. */
export function SavedSync() {
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user.id ?? null;
  const synced = useRef<string | null>(null);

  useEffect(() => {
    if (isPending) return;
    const { signedIn, ids, setAll, setSignedIn, clear } = useSaved.getState();
    if (!userId) {
      synced.current = null;
      // signed out: don't leave the previous account's list on a shared device
      if (signedIn) {
        clear();
        setSignedIn(false);
      }
      return;
    }
    if (synced.current === userId) return;
    synced.current = userId;
    // a previous account's mirror must not be merged into this one
    const local = signedIn ? [] : ids;
    fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: local }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { ids: string[] }) => {
        setAll(d.ids);
        setSignedIn(true);
      })
      .catch(() => {
        synced.current = null;
      });
  }, [userId, isPending]);

  return null;
}
