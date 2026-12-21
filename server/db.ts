
// Load dotenv immediately - this file gets imported before server/index.ts runs
import { config } from "dotenv";
import { resolve } from "path";

const envPath = resolve(process.cwd(), ".env");
console.log("🔧 Loading .env in db.ts from:", envPath);
const result = config({ path: envPath });
if (result.error) {
  console.error("❌ Error loading .env in db.ts:", result.error);
} else {
  console.log("✅ .env loaded successfully in db.ts");
  console.log("📦 Loaded variables:", Object.keys(result.parsed || {}));
}

import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";

console.log("🔍 Database environment check:");
console.log("  NODE_ENV:", process.env.NODE_ENV || "undefined");
console.log("  DATABASE_URL:", process.env.DATABASE_URL ? "✅ Set" : "❌ Missing");

if (!process.env.DATABASE_URL) {
  console.error("❌ DATABASE_URL is not set!");
  console.error("📋 Troubleshooting steps:");
  console.error("   1. Ensure .env file exists in project root");
  console.error("   2. Check .env file contains: DATABASE_URL=\"your_connection_string\"");
  console.error("   3. Restart the development server after making changes");
  throw new Error(
    "DATABASE_URL must be set. Check your .env file and ensure it's properly formatted."
  );
}

const isLocalDb = /^(localhost|127\.0\.0\.1)/.test(
  process.env.DATABASE_URL!.replace(/^[a-z]+:\/\/[^@]*@/, "")
);

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocalDb ? false : (true as any),
  // Times are stored in UTC and shown in Eastern time (see shared/shiftTimes.ts). The app writes UTC, so the database's
  // own clock (now()) must be UTC too, or the times it fills in are off by its time zone: 5 hours on one set to Eastern.
  options: "-c TimeZone=UTC",
});
export const db = drizzle(pool, { schema });