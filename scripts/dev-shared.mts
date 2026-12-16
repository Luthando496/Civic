// Shared helpers for the development-only scripts in this folder.
// These scripts talk to your Supabase project. Never run them against production.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const DEMO_EMAIL_DOMAIN = "civicpulse.test";

export const DEMO_USERS = [
  { key: "res1", name: "Demo Resident 1", role: null },
  { key: "res2", name: "Demo Resident 2", role: null },
  { key: "res3", name: "Demo Resident 3", role: null },
  { key: "res4", name: "Demo Resident 4", role: null },
  { key: "res5", name: "Demo Resident 5", role: null },
  { key: "mod", name: "Demo Moderator", role: "moderator" },
  { key: "admin", name: "Demo Admin", role: "admin" },
] as const;

export type DemoKey = (typeof DEMO_USERS)[number]["key"];

export function emailFor(key: string) {
  return `${key}@${DEMO_EMAIL_DOMAIN}`;
}

export function fail(message: string): never {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) fail(`${name} is missing. Add it to .env.local (see .env.example).`);
  return value;
}

/** Refuses to run unless the person typed --confirm-dev, and says where it is pointed. */
export function requireDevConfirmation() {
  const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  console.log(`Target project: ${new URL(url).host}`);
  if (!process.argv.includes("--confirm-dev")) {
    fail("This writes to the project above. Re-run with --confirm-dev if it is your DEVELOPMENT project.");
  }
}

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

/** Uses the secret key: bypasses security rules. For setup scripts only. */
export function adminClient(): SupabaseClient {
  return createClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("SUPABASE_SECRET_KEY"),
    noSession,
  );
}

export function anonClient(): SupabaseClient {
  return createClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    noSession,
  );
}

/** A client signed in as one demo user, subject to the same rules as a browser. */
export async function signedInClient(key: DemoKey): Promise<SupabaseClient> {
  const client = anonClient();
  const { error } = await client.auth.signInWithPassword({
    email: emailFor(key),
    password: requireEnv("DEV_SEED_PASSWORD"),
  });
  if (error) fail(`Could not sign in as ${emailFor(key)}: ${error.message}`);
  return client;
}
