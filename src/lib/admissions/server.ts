import { revalidateTag } from "next/cache";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ADMISSIONS_TAG, forgetAdmissions } from "./store";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const plain = { auth: { persistSession: false, autoRefreshToken: false } };

/** The updater's own access. Never reached until a caller has been authorised. */
export function serviceDb(): SupabaseClient {
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_KEY is not set on this deployment.");
  return createClient(URL_, key, plain);
}

/** Asks the database, with the caller's own token, whether they are an admin. */
export async function callerIsAdmin(req: Request): Promise<boolean> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return false;
  const db = createClient(URL_, ANON, { ...plain, global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data, error } = await db.rpc("is_admin");
  return !error && data === true;
}

/** Makes the public pages pick up new dates on the next visit. */
export function publishDates() {
  forgetAdmissions();
  revalidateTag(ADMISSIONS_TAG, { expire: 0 });
}
