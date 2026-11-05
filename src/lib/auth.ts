import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { isAdminEmail, sendAuthEmail } from "./email";
import { phone as phoneRule } from "./validation";
import { deleteBlobs } from "./uploads";
import { isAvatarUrl } from "./uploads-config";

const DAY = 60 * 60 * 24;

function createAuth() {
  if (process.env.NODE_ENV === "production" && !process.env.BETTER_AUTH_SECRET) {
    throw new Error("BETTER_AUTH_SECRET is required in production");
  }
  return betterAuth({
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),
    baseURL: process.env.BETTER_AUTH_URL,
    // BETTER_AUTH_TRUSTED_ORIGINS: extra origins (www, custom domains), comma-separated.
    trustedOrigins: [process.env.BETTER_AUTH_URL, ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "").split(",")]
      .map((o) => o?.trim())
      .filter((o): o is string => Boolean(o)),
    // Google links to an existing password account only once that account's email is verified (the
    // default). Deliberately no trustedProviders / allowDifferentEmails: both enable account takeover.
    account: { accountLinking: { enabled: true } },
    session: {
      expiresIn: 30 * DAY,
      updateAge: DAY,
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    rateLimit: {
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 5 },
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      sendResetPassword: async ({ user, url }) => {
        await sendAuthEmail({ to: user.email, subject: "Reset your Bueno password", heading: "Reset your password", cta: "Reset password", url });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendVerificationEmail: async ({ user, url }) => {
        await sendAuthEmail({ to: user.email, subject: "Verify your Bueno email", heading: "Verify your email", cta: "Verify email", url });
      },
      // Admin is only granted to a verified address (see databaseHooks below).
      afterEmailVerification: async (user) => {
        if (isAdminEmail(user.email)) {
          await getDb().update(schema.user).set({ role: "admin" }).where(eq(schema.user.id, user.id));
        }
      },
    },
    socialProviders:
      process.env.NEXT_PUBLIC_GOOGLE_ENABLED === "true" && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            },
          }
        : {},
    user: {
      deleteUser: { enabled: true },
      additionalFields: {
        role: { type: "string", defaultValue: "customer", input: false },
        phone: { type: "string", required: false },
      },
    },
    hooks: {
      // The main admin (an ADMIN_EMAILS address) signs up and signs in with ADMIN_SECRET as the password.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email" && ctx.path !== "/sign-in/email") return;
        const { email, password } = (ctx.body ?? {}) as { email?: unknown; password?: unknown };
        if (typeof email !== "string" || !isAdminEmail(email)) return;
        const secret = process.env.ADMIN_SECRET;
        if (!secret) throw new APIError("FORBIDDEN", { message: "Admin sign-in is not configured (ADMIN_SECRET is missing)." });
        if (password !== secret) throw new APIError("UNAUTHORIZED", { message: "Invalid email or password" });
      }),
    },
    databaseHooks: {
      user: {
        create: {
          // Admin-email sign-ups get here only after the ADMIN_SECRET check above (email/password) or a
          // verified Google email, so they are admin immediately; everyone else starts as a customer.
          before: async (user) => ({
            data: {
              ...user,
              role: isAdminEmail(user.email) && (user.emailVerified || Boolean(process.env.ADMIN_SECRET)) ? "admin" : "customer",
            },
          }),
        },
        update: {
          // Profile photos come from our own Blob uploads; refuse any other URL a client tries to set.
          before: async (data, ctx) => {
            if (typeof data.phone === "string" && data.phone !== "" && !phoneRule.safeParse(data.phone).success) return false;
            if (!("image" in data)) return;
            const sessionUser = ctx?.context.session?.user;
            if (data.image != null && (!sessionUser || typeof data.image !== "string" || !isAvatarUrl(data.image, sessionUser.id))) return false;
            // Best-effort cleanup of the replaced or removed photo.
            if (sessionUser?.image && sessionUser.image !== data.image) await deleteBlobs([sessionUser.image]);
          },
        },
      },
    },
    plugins: [nextCookies()], // keep last
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

/** Lazy so importing this module never requires a database connection. */
export function getAuth() {
  return (instance ??= createAuth());
}
