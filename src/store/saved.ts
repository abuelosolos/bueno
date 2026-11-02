import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SavedState {
  /** Newest first. Guests: the whole truth. Signed in: a mirror of the database, kept in step by SavedSync. */
  ids: string[];
  signedIn: boolean;
  toggle: (id: string) => void;
  setAll: (ids: string[]) => void;
  setSignedIn: (v: boolean) => void;
  clear: () => void;
}

const send = (productId: string, on: boolean) =>
  fetch("/api/saved", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId, on }),
  }).then((r) => {
    if (!r.ok) throw new Error("save failed");
  });

export const useSaved = create<SavedState>()(
  persist(
    (set, get) => ({
      ids: [],
      signedIn: false,
      toggle: (id) => {
        const on = !get().ids.includes(id);
        set((s) => ({ ids: on ? [id, ...s.ids] : s.ids.filter((x) => x !== id) }));
        if (get().signedIn) {
          // optimistic; undo if the server refused
          send(id, on).catch(() => set((s) => ({ ids: on ? s.ids.filter((x) => x !== id) : [id, ...s.ids] })));
        }
      },
      setAll: (ids) => set({ ids }),
      setSignedIn: (signedIn) => set({ signedIn }),
      clear: () => set({ ids: [] }),
    }),
    { name: "xbk-saved", version: 1, partialize: (s) => ({ ids: s.ids, signedIn: s.signedIn }) },
  ),
);

export const isSaved = (id: string) => (s: SavedState) => s.ids.includes(id);
