import { unstable_cache } from "next/cache";
import { supabase } from "@/lib/supabase";
import snapshot from "./snapshot.json";
import { daysBetween, longDate, type AdmissionChange, type AdmissionFacts, type AdmissionSource, type AdmissionWindow } from "./types";

export const ADMISSIONS_TAG = "admissions";

/** The public half of a source: what it is, and whether its last check worked. */
export interface SourceStatus {
  id: string;
  kind: AdmissionSource["kind"];
  university: string | null;
  country: string;
  name: string;
  address: string;
  last_ok_at: string | null;
  problem: string | null;
}

export interface Admissions {
  sources: SourceStatus[];
  windows: AdmissionWindow[];
  facts: AdmissionFacts[];
  changes: AdmissionChange[];
  /** True once dates come from the database the updater writes to. */
  automatic?: boolean;
}

const PAGE = 1000; // the most rows the database returns at once
const WINDOW = "id, source, university, country, programme, level, detail, intake, opens, closes, tuition, condition, barred, url, checked";
const NO_TABLE = new Set(["PGRST205", "42P01"]);

async function fromDatabase(): Promise<Admissions | null> {
  const sources = await supabase.from("admission_sources").select("id, kind, university, country, name, address, last_ok_at, problem");
  // Migration 0031 has not been run on this database yet.
  if (sources.error && NO_TABLE.has(sources.error.code)) return null;
  if (sources.error) throw sources.error;

  const windows: AdmissionWindow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase.from("admission_windows").select(WINDOW).order("id").range(from, from + PAGE - 1);
    if (error) throw error;
    windows.push(...((data ?? []) as AdmissionWindow[]));
    if (!data || data.length < PAGE) break;
  }
  // Until the updater has read a source for the first time, show the dates that
  // came with this version instead of a gap.
  const unread = new Set(sources.data.filter((s) => !s.last_ok_at).map((s) => s.id));
  windows.push(...(snapshot as unknown as Admissions).windows.filter((w) => unread.has(w.source)));

  const [facts, changes] = await Promise.all([
    supabase.from("admission_facts").select("university, whoCanApply:who_can_apply, english, fee, scholarship, source, checked"),
    supabase.from("admission_changes").select("source, university, country, kind, programmes, programme, intake, before, after, seen").order("id", { ascending: false }).limit(40),
  ]);
  return {
    sources: sources.data as SourceStatus[],
    windows,
    facts: (facts.data ?? []) as AdmissionFacts[],
    changes: (changes.data ?? []) as AdmissionChange[],
    automatic: true,
  };
}

const cached = unstable_cache(fromDatabase, ["admissions-v2"], { tags: [ADMISSIONS_TAG], revalidate: 3600 });

// The cache holds entries up to 2 MB, so a large set is also kept in memory for
// a few minutes rather than read again for every visitor.
let memory: { at: number; data: Admissions } | null = null;
const KEEP_MS = 5 * 60_000;

export async function loadAdmissions(): Promise<Admissions> {
  if (memory && Date.now() - memory.at < KEEP_MS) return memory.data;
  try {
    const data = (await cached()) ?? (snapshot as unknown as Admissions);
    memory = { at: Date.now(), data };
    return data;
  } catch (e) {
    console.error("Could not load application dates:", e);
    return memory?.data ?? { sources: [], windows: [], facts: [], changes: [] };
  }
}

/**
 * How recently the dates were read, in words a visitor sees. It only says "every
 * day" while that is happening: if the updater stops, so does the claim.
 */
export function freshness(data: Admissions, today: string): { daily: boolean; words: string } {
  const updated = data.sources.reduce((latest, s) => (s.last_ok_at && s.last_ok_at > latest ? s.last_ok_at : latest), "");
  if (data.automatic && updated && daysBetween(updated.slice(0, 10), today) <= 2) return { daily: true, words: "checked every day" };
  const read = data.windows.reduce((latest, w) => (w.checked > latest ? w.checked : latest), "");
  return { daily: false, words: read ? `last read on ${longDate(read)}` : "read by us" };
}

export function forgetAdmissions() {
  memory = null;
}
