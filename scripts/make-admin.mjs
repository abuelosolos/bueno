// Usage: npm run make-admin -- you@example.com
// Marks an existing account as admin (and verified) directly in the database. No email delivery needed.
import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

nextEnv.loadEnvConfig(process.cwd());
const email = process.argv[2]?.trim().toLowerCase();
if (!email) { console.error("Usage: npm run make-admin -- you@example.com"); process.exit(1); }
const sql = neon(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL);
const rows = await sql`UPDATE "user" SET role = 'admin', email_verified = true WHERE lower(email) = ${email} RETURNING email`;
if (!rows.length) { console.error(`No account found for ${email}. Sign up on the site first.`); process.exit(1); }
console.log(`${rows[0].email} is now an admin.`);
