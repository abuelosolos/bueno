"use client";

import { Envelope, LinkSimple, Package, Camera, Image as ImageIcon, PencilSimple, Trash, User, UserCheck, X } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { AddressesSection } from "@/components/account/AddressesSection";
import { SecuritySection } from "@/components/account/SecuritySection";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { PhoneField } from "@/components/ui/PhoneField";
import { Field } from "@/components/ui/Field";
import type { SavedAddress } from "@/lib/addresses";
import { EASE } from "@/lib/motion";
import { authClient } from "@/lib/auth-client";
import { avatarPrefix, photoFileProblem, PHOTO_TYPES } from "@/lib/uploads-config";
import { useFieldErrors } from "@/lib/use-field-errors";
import { cn } from "@/lib/utils";
import { fullName as fullNameRule, newPassword, phone as phoneRule } from "@/lib/validation";

const profileSchema = z.object({ name: fullNameRule, phone: phoneRule.or(z.literal("")) });
const passwordSchema = z.object({ current: z.string().min(1, "Enter your current password."), next: newPassword });

type Account = { name: string; email: string; image: string | null; phone: string };

export const SETTINGS_ITEMS: { id: string; label: string; Icon: ComponentType<{ size?: number; "aria-hidden"?: boolean }> }[] = [
  { id: "account", label: "Account Details", Icon: User },
  { id: "addresses", label: "Delivery Addresses", Icon: Package },
  { id: "communication", label: "Communication Preferences", Icon: Envelope },
  { id: "linked", label: "Linked Accounts", Icon: LinkSimple },
  { id: "privacy", label: "Privacy & Security", Icon: UserCheck },
];

/** Body of one settings section (heading and chrome come from AccountTabs). */
export function SettingsContent({ id, user, addresses }: { id: string; user: Account; addresses: SavedAddress[] }) {
  return id === "account" ? (
    <AccountDetails user={user} />
  ) : id === "addresses" ? (
    <AddressesSection addresses={addresses} />
  ) : id === "linked" ? (
    <LinkedAccounts />
  ) : id === "privacy" ? (
    <SecuritySection />
  ) : (
    <p className="text-fs-16 text-mute">
      We email you about your orders at {user.email}: confirmation when payment succeeds and an update when it ships.
    </p>
  );
}

function AccountDetails({ user }: { user: Account }) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [photoMenu, setPhotoMenu] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const [hasPassword, setHasPassword] = useState(false);
  const [accountsLoaded, setAccountsLoaded] = useState(false);
  const [editingPassword, setEditingPassword] = useState(false);
  const [phone, setPhone] = useState(user.phone);
  const nameV = useFieldErrors(profileSchema);
  const passV = useFieldErrors(passwordSchema);

  useEffect(() => {
    authClient.listAccounts().then(({ data }) => {
      setHasPassword(!!data?.some((a) => a.providerId === "credential"));
      setAccountsLoaded(true);
    });
  }, []);

  /** Google-only accounts have no password; the reset link lets them choose one. */
  async function sendSetPasswordLink() {
    setBusy(true);
    setMsg(null);
    const { error } = await authClient.requestPasswordReset({ email: user.email, redirectTo: "/reset-password" });
    setBusy(false);
    setMsg(error ? { ok: false, text: error.message ?? "Couldn't send the email." } : { ok: true, text: `We emailed a link to ${user.email} to set your password.` });
  }

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (!nameV.checkAll({ name, phone })) return;
    setBusy(true);
    setMsg(null);
    const { error } = await authClient.updateUser({ name: name.trim(), phone });
    setBusy(false);
    setMsg(error ? { ok: false, text: error.message ?? "Couldn't save." } : { ok: true, text: "Saved." });
    if (!error) router.refresh();
  }

  async function changePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const problem = photoFileProblem(file);
    if (problem) return setMsg({ ok: false, text: problem });
    setBusy(true);
    setMsg(null);
    try {
      const { data } = await authClient.getSession();
      if (!data) throw new Error("Sign in again to change your photo.");
      const blob = await upload(`${avatarPrefix(data.user.id)}${file.name}`, file, { access: "public", handleUploadUrl: "/account/avatar-upload" });
      const { error } = await authClient.updateUser({ image: blob.url });
      if (error) throw new Error(error.message ?? "Couldn't save your photo.");
      setMsg({ ok: true, text: "Photo updated." });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error && err.message && !/token|blob/i.test(err.message) ? err.message : "Photo uploads aren't available right now." });
    }
    setBusy(false);
  }

  async function removePhoto() {
    setBusy(true);
    setMsg(null);
    const { error } = await authClient.updateUser({ image: null });
    setBusy(false);
    setMsg(error ? { ok: false, text: error.message ?? "Couldn't remove your photo." } : { ok: true, text: "Photo removed." });
    if (!error) router.refresh();
  }

  async function savePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!passV.checkAll({ current: String(f.get("current")), next: String(f.get("next")) })) return;
    setBusy(true);
    setMsg(null);
    const { error } = await authClient.changePassword({
      currentPassword: String(f.get("current")),
      newPassword: String(f.get("next")),
      revokeOtherSessions: true,
    });
    setBusy(false);
    setMsg(error ? { ok: false, text: error.message ?? "Couldn't change password." } : { ok: true, text: "Password updated." });
    if (!error) setEditingPassword(false);
  }

  const initials = user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  const changed = (name.trim() !== user.name && !!name.trim()) || phone !== user.phone;

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-2 pb-2">
        <div className="relative">
          <div aria-hidden className="grid size-24 place-items-center overflow-hidden rounded-full bg-cloud text-fs-32 font-medium">
            {/* eslint-disable-next-line @next/next/no-img-element -- plain img: Google avatar hosts aren't in remotePatterns */}
            {user.image ? <img src={user.image} alt="" className="size-full object-cover" /> : initials || "X"}
          </div>
          <button
            type="button"
            disabled={busy}
            aria-label={user.image ? "Change photo" : "Add photo"}
            onClick={() => (user.image ? setPhotoMenu(true) : photoInput.current?.click())}
            className="absolute -bottom-1 -right-1 grid size-9 place-items-center rounded-full border border-hairline bg-white text-ink transition hover:bg-cloud disabled:opacity-50"
          >
            <Camera size={18} aria-hidden />
          </button>
          <input ref={photoInput} type="file" accept={PHOTO_TYPES.join(",")} onChange={changePhoto} className="hidden" aria-label="Profile photo" />
        </div>
      </div>

      <AnimatePresence>
        {photoMenu && (
          <>
            <motion.div
              key="photo-backdrop"
              className="fixed inset-0 z-[60] bg-black/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPhotoMenu(false)}
            />
            <motion.div
              key="photo-sheet"
              role="dialog"
              aria-label="Profile photo"
              className="fixed inset-x-0 bottom-0 z-[70] mx-auto flex w-full max-w-md flex-col rounded-t-[24px] bg-white pb-[env(safe-area-inset-bottom)]"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.4, ease: EASE }}
            >
              <div className="flex items-center justify-between px-5 py-4">
                <h2 className="text-fs-24 font-medium">Profile photo</h2>
                <button type="button" aria-label="Close" onClick={() => setPhotoMenu(false)} className="flex size-10 items-center justify-center rounded-full bg-cloud">
                  <X size={18} aria-hidden />
                </button>
              </div>
              <div className="space-y-1 px-3 pb-5">
                <button
                  type="button"
                  onClick={() => {
                    setPhotoMenu(false);
                    photoInput.current?.click();
                  }}
                  className="flex h-14 w-full items-center gap-4 rounded-xl px-2 text-left text-fs-16 font-medium transition hover:bg-cloud"
                >
                  <ImageIcon size={24} aria-hidden />
                  Replace photo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPhotoMenu(false);
                    removePhoto();
                  }}
                  className="flex h-14 w-full items-center gap-4 rounded-xl px-2 text-left text-fs-16 font-medium transition hover:bg-cloud"
                >
                  <Trash size={24} aria-hidden />
                  Delete photo
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <form id="name-form" onSubmit={saveName} noValidate className="space-y-4">
        <Field
          label="Name"
          labelVisible
          filled
          {...nameV.props("name")}
          name="name"
          value={name}
          onChange={(e) => {
            nameV.props("name").onChange(e);
            setName(e.target.value);
          }}
          autoComplete="name"
        />
        <Field label="Email address" labelVisible filled type="email" value={user.email} disabled readOnly />
        <PhoneField
          labelVisible
          filled
          value={phone}
          onValueChange={(v) => {
            setPhone(v);
            if (nameV.errors.phone) nameV.check("phone", v);
          }}
          error={nameV.errors.phone}
          onBlur={() => phone && nameV.check("phone", phone)}
        />
      </form>

      {accountsLoaded && !hasPassword && (
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-fs-16 font-medium">Password</p>
            <p className="text-fs-16 text-mute">You sign in with Google. Add a password to also sign in with your email.</p>
          </div>
          <button type="button" disabled={busy} onClick={sendSetPasswordLink} className="shrink-0 text-fs-14 font-medium underline underline-offset-4">
            Set password
          </button>
        </div>
      )}

      {hasPassword && (
        <div>
          <span className="mb-1 block text-fs-14 text-mute">Password</span>
          <div className="flex h-12 items-center justify-between rounded-field bg-cloud pl-4 pr-2 text-fs-16">
            <span aria-hidden>••••••••••••</span>
            <button
              type="button"
              aria-label={editingPassword ? "Cancel changing password" : "Change password"}
              onClick={() => setEditingPassword((v) => !v)}
              className="grid size-8 place-items-center rounded-full transition hover:bg-black/5"
            >
              {editingPassword ? <X size={20} aria-hidden /> : <PencilSimple size={20} aria-hidden />}
            </button>
          </div>
          {editingPassword && (
            <form onSubmit={savePassword} noValidate className="mt-4 space-y-4">
              <Field label="Current password" labelVisible filled {...passV.props("current")} name="current" type="password" autoComplete="current-password" />
              <Field label="New password" labelVisible filled {...passV.props("next")} name="next" type="password" placeholder="8+ characters" autoComplete="new-password" />
              <Button type="submit" disabled={busy} className="w-full md:w-auto">
                Update Password
              </Button>
            </form>
          )}
        </div>
      )}

      <Button type="submit" form="name-form" disabled={busy || !changed} className="w-full md:w-auto">
        Save
      </Button>

      {msg && (
        <p role="status" className={cn("text-fs-14 font-medium", msg.ok ? "text-success" : "text-sale")}>
          {msg.text}
        </p>
      )}
    </div>
  );
}

const PROVIDERS: Record<string, string> = { credential: "Email & password", google: "Google" };

function LinkedAccounts() {
  const [list, setList] = useState<{ id: string; providerId: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => authClient.listAccounts().then(({ data }) => setList((data ?? []).map((a) => ({ id: a.id, providerId: a.providerId }))));
  useEffect(() => {
    load();
  }, []);

  async function connect() {
    setBusy(true);
    setError(null);
    const { error } = await authClient.linkSocial({ provider: "google", callbackURL: "/account?tab=settings&section=linked" });
    if (error) {
      setError(error.message ?? "Google isn't available right now.");
      setBusy(false);
    }
  }

  async function unlink(accountId: string) {
    setBusy(true);
    setError(null);
    const { error } = await authClient.unlinkAccount({ accountId });
    if (error) setError(error.message ?? "Couldn't unlink.");
    await load();
    setBusy(false);
  }

  if (!list) return <p className="text-fs-16 text-mute">Loading…</p>;
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-hairline-soft border-y border-hairline-soft">
        {list.map(({ id, providerId }) => (
          <li key={id} className="flex items-center justify-between py-4 text-fs-16">
            {PROVIDERS[providerId] ?? providerId}
            {providerId !== "credential" && list.length > 1 ? (
              <button type="button" disabled={busy} onClick={() => unlink(id)} className="text-fs-14 font-medium underline underline-offset-4">
                Unlink
              </button>
            ) : (
              <span className="text-fs-14 text-mute">Connected</span>
            )}
          </li>
        ))}
      </ul>
      {process.env.NEXT_PUBLIC_GOOGLE_ENABLED === "true" && !list.some((a) => a.providerId === "google") && (
        <Button variant="outline" disabled={busy} onClick={connect}>
          Connect Google
        </Button>
      )}
      {error && <p role="alert" className="text-fs-14 font-medium text-sale">{error}</p>}
    </div>
  );
}
