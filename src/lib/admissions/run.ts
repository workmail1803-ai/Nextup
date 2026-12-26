import type { SupabaseClient } from "@supabase/supabase-js";
import { checkSource, whatChanged } from "./check";
import { todayInEurope, type AdmissionSource, type AdmissionWindow } from "./types";

const CHUNK = 400;
/** The ids of a delete travel in the address, and a long address is refused. */
const DELETE_CHUNK = 100;
/** The most rows the database returns to one read. */
const PAGE = 1000;
/** How many sites to read at once. Each one is still read slowly, one page at a time. */
const AT_ONCE = 12;
/** A source is due again after this long. */
const EVERY_MS = 20 * 3600_000;

type Row = AdmissionSource & { last_ok_at: string | null };

/** Everything saved for one source. Common App alone has more rows than one read returns. */
async function savedWindows(db: SupabaseClient, source: string): Promise<AdmissionWindow[]> {
  const rows: AdmissionWindow[] = [];
  for (;;) {
    const { data, error } = await db
      .from("admission_windows")
      .select("*")
      .eq("source", source)
      .order("id")
      .range(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...(data as AdmissionWindow[]));
  }
}

/** Checks one source and saves the result. Returns a problem in words, or null. */
export async function runSource(db: SupabaseClient, source: Row): Promise<string | null> {
  const today = todayInEurope();
  const started = new Date().toISOString();
  // Claimed first, so two overlapping runs don't read the same site.
  await db.from("admission_sources").update({ last_run_at: started }).eq("id", source.id);
  try {
    const found = await checkSource(source, today);
    const old = await savedWindows(db, source.id);

    // A portal losing most of its programmes overnight is a fault, not news.
    if (old.length > 20 && found.length < old.length * 0.3) {
      throw new Error(`Only ${found.length} programmes were found, down from ${old.length}. Kept the earlier dates.`);
    }
    for (let i = 0; i < found.length; i += CHUNK) {
      const { error: e } = await db.from("admission_windows").upsert(found.slice(i, i + CHUNK));
      if (e) throw e;
    }
    const keep = new Set(found.map((w) => w.id));
    const gone = old.filter((w) => !keep.has(w.id)).map((w) => w.id);
    for (let i = 0; i < gone.length; i += DELETE_CHUNK) {
      const { error: e } = await db.from("admission_windows").delete().in("id", gone.slice(i, i + DELETE_CHUNK));
      if (e) throw e;
    }
    // The first read of a source is all new, which tells visitors nothing.
    const changes = source.last_ok_at ? whatChanged(old, found, today) : [];
    if (changes.length) await db.from("admission_changes").insert(changes);
    await db.from("admission_sources").update({ last_ok_at: started, problem: null }).eq("id", source.id);
    return null;
  } catch (e) {
    const problem = e instanceof Error ? e.message : "The check failed.";
    await db.from("admission_sources").update({ problem }).eq("id", source.id);
    return problem;
  }
}

/** Works through the sources that have waited longest, until the time is nearly up. */
export async function runDue(db: SupabaseClient, budgetMs: number) {
  const stopAt = Date.now() + budgetMs;
  const { data, error } = await db
    .from("admission_sources")
    .select("id, kind, university, country, name, address, rules, note, last_ok_at")
    .eq("is_active", true)
    .or(`last_run_at.is.null,last_run_at.lt.${new Date(Date.now() - EVERY_MS).toISOString()}`)
    .order("last_run_at", { ascending: true, nullsFirst: true })
    .limit(200);
  if (error) throw error;
  const queue = (data ?? []) as Row[];
  let checked = 0;
  const problems: string[] = [];
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      // The largest portal takes about three minutes, so leave room to finish one.
      while (queue.length && Date.now() < stopAt - 190_000) {
        const source = queue.shift()!;
        const problem = await runSource(db, source);
        checked += 1;
        if (problem) problems.push(`${source.id}: ${problem}`);
      }
    }),
  );
  return { checked, problems, waiting: queue.length };
}
