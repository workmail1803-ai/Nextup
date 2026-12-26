// POST /api/admissions/check — admin only.
//   { find }   universities whose name matches, for the "add a source" form
//   { test }   reads a source and returns the dates found, saving nothing
//   { id }     checks one saved source now and saves the result

import { NextResponse } from "next/server";
import { checkSource } from "@/lib/admissions/check";
import { ALL_SLUGS } from "@/lib/admissions/directory";
import { runSource } from "@/lib/admissions/run";
import { callerIsAdmin, publishDates, serviceDb } from "@/lib/admissions/server";
import { todayInEurope, type AdmissionSource } from "@/lib/admissions/types";

export const maxDuration = 300;

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Only ordinary public web addresses: never this server or a private network. */
function isPublicPage(address: string): boolean {
  try {
    const { protocol, hostname } = new URL(address);
    return protocol === "https:" && /\.[a-z]{2,}$/i.test(hostname) && !/(^|\.)(localhost|local|internal)$/i.test(hostname);
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  if (!(await callerIsAdmin(req))) return bad("Admins only.", 403);
  const body = (await req.json().catch(() => null)) as { find?: string; test?: AdmissionSource; id?: string } | null;

  if (typeof body?.find === "string") {
    const words = body.find.trim().toLowerCase();
    const matches = words.length < 2 ? [] : [...ALL_SLUGS].filter(([, u]) => u.name.toLowerCase().includes(words)).slice(0, 8);
    return NextResponse.json({ matches: matches.map(([slug, u]) => ({ slug, name: u.name, country: u.country, website: u.website })) });
  }

  if (body?.test) {
    if (body.test.kind !== "page" || !isPublicPage(body.test.address)) return bad("Use the full https address of an official page.");
    try {
      return NextResponse.json({ windows: await checkSource(body.test, todayInEurope()) });
    } catch (e) {
      return NextResponse.json({ problem: e instanceof Error ? e.message : "The page could not be read." });
    }
  }

  if (typeof body?.id === "string") {
    const db = serviceDb();
    const { data, error } = await db
      .from("admission_sources")
      .select("id, kind, university, country, name, address, rules, note, last_ok_at")
      .eq("id", body.id)
      .maybeSingle();
    if (error) return bad(error.message, 500);
    if (!data) return bad("That source no longer exists.", 404);
    const problem = await runSource(db, data as AdmissionSource & { last_ok_at: string | null });
    publishDates();
    return NextResponse.json({ problem });
  }

  return bad("Nothing to do.");
}
