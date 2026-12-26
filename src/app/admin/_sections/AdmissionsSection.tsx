"use client";

// =============================================================================
// AdmissionsSection — where the application dates on /universities come from.
//
// Nobody types a date here. Staff point at an official page and say which
// sentence holds the date; the updater reads it from then on. That is why the
// form asks for the university's own words, and why "Test" comes before "Save".
// =============================================================================

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, ExternalLink, Loader2, Pause, Play, Plus, RefreshCw } from "lucide-react";
import { staffSupabase } from "@/lib/auth/supabase-staff";
import { LEVELS, longDate, type AdmissionSource, type AdmissionWindow, type Level } from "@/lib/admissions/types";

type Source = AdmissionSource & { is_active: boolean; last_run_at: string | null; last_ok_at: string | null; problem: string | null };
type Match = { slug: string; name: string; country: string; website: string };

const input =
  "w-full rounded-lg bg-[var(--ad-bg-raised)] px-3 py-2 text-[12px] text-[var(--ad-text)] border border-[var(--ad-border)] focus:border-[var(--ad-accent)] focus:outline-none transition-colors placeholder:text-[var(--ad-text-quaternary)]";
const label = "block text-[11px] font-medium text-[var(--ad-text-tertiary)] mb-1.5";
const primary =
  "flex items-center gap-2 rounded-lg bg-[var(--ad-accent)] px-3.5 py-2 text-[12px] font-medium text-white hover:bg-[var(--ad-accent-hover)] disabled:opacity-60";
const quiet =
  "flex items-center gap-1.5 rounded-lg border border-[var(--ad-border)] px-3 py-1.5 text-[12px] text-[var(--ad-text-secondary)] hover:bg-[var(--ad-surface)] disabled:opacity-50";

async function ask<T>(body: unknown): Promise<T> {
  const { data } = await staffSupabase.auth.getSession();
  const res = await fetch("/api/admissions/check", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? "That didn't work.");
  return json as T;
}

const when = (iso: string | null) => (iso ? longDate(iso.slice(0, 10)) : "never");

export function AdmissionsSection() {
  const [sources, setSources] = useState<Source[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await staffSupabase.from("admission_sources").select("*").order("name");
    if (error) {
      if (error.code === "PGRST205" || error.code === "42P01") return setState("missing");
      setErr(error.message);
    }
    setSources((data as Source[]) ?? []);
    setState("ready");
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  async function check(s: Source) {
    setBusy(s.id);
    setErr(null);
    try {
      await ask({ id: s.id });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "The check failed.");
    } finally {
      setBusy(null);
    }
  }

  async function toggle(s: Source) {
    // Ask for the row back: a blocked write also answers "success", with no rows.
    const { data, error } = await staffSupabase.from("admission_sources").update({ is_active: !s.is_active }).eq("id", s.id).select("id");
    if (error || !data?.length) setErr(error?.message ?? "Only an admin can change this.");
    await load();
  }

  const shown = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return sources
      .filter((s) => !q || `${s.name} ${s.country} ${s.address}`.toLowerCase().includes(q))
      .sort((a, b) => Number(Boolean(b.problem)) - Number(Boolean(a.problem)) || a.name.localeCompare(b.name));
  }, [sources, filter]);
  const problems = sources.filter((s) => s.problem && s.is_active).length;

  if (state === "missing") {
    return (
      <div className="admin-card px-6 py-12 text-center">
        <p className="text-[13px] font-medium text-[var(--ad-text)]">One database step is left</p>
        <p className="mx-auto mt-1 max-w-md text-[12px] text-[var(--ad-text-tertiary)]">
          Run <code>supabase/migrations/0031_admissions.sql</code> in the Supabase SQL editor. Until then the website shows
          the dates that came with this version, and nothing updates by itself.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--ad-text)]">University dates</h2>
          <p className="mt-1 max-w-xl text-[13px] text-[var(--ad-text-tertiary)]">
            Each source below is read about once a day, and the Universities page changes by itself. If a check fails, the
            earlier dates stay on the site with a note asking students to confirm them.
          </p>
        </div>
        <button className={primary} onClick={() => setAdding((v) => !v)}>
          <Plus className="h-4 w-4" /> Add a university
        </button>
      </div>

      {err && <div className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-[12px] text-red-400" role="alert">{err}</div>}
      {adding && <AddSource onSaved={() => { setAdding(false); void load(); }} />}

      <div className="mb-3 flex flex-wrap items-center gap-3">
        <input className={`${input} max-w-xs`} placeholder="Find a source" aria-label="Find a source" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <p className="text-[12px] text-[var(--ad-text-tertiary)]">
          {sources.length} sources{problems > 0 && <span className="text-amber-400">, {problems} need a look</span>}
        </p>
      </div>

      {state === "loading" ? (
        <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-[var(--ad-text-tertiary)]" /></div>
      ) : (
        <div className="admin-card divide-y divide-[var(--ad-border-subtle)]">
          {shown.map((s) => (
            <div key={s.id} className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 ${s.is_active ? "" : "opacity-50"}`}>
              <div className="min-w-[240px] flex-1">
                <p className="text-[13px] font-medium text-[var(--ad-text)]">
                  {s.name} <span className="font-normal text-[var(--ad-text-tertiary)]">{s.country}{s.university || s.kind === "commonapp" ? "" : ", whole country"}</span>
                </p>
                {s.problem ? (
                  <p className="mt-0.5 flex items-start gap-1.5 text-[12px] text-amber-400"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-none" />{s.problem}</p>
                ) : (
                  <p className="mt-0.5 text-[12px] text-[var(--ad-text-tertiary)]">{s.kind === "portal" ? "Every programme, from its portal" : s.kind === "commonapp" ? "Every member college, from one official file" : `${s.rules.length} ${s.rules.length === 1 ? "date" : "dates"} from one page`}</p>
                )}
              </div>
              <p className="w-36 text-[12px] text-[var(--ad-text-tertiary)]">Confirmed {when(s.last_ok_at)}</p>
              <div className="flex gap-1.5">
                <a className={quiet} href={s.kind === "portal" ? `https://${s.address}/courses/browse` : s.address} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-3.5 w-3.5" /> Open</a>
                <button className={quiet} disabled={busy !== null} onClick={() => check(s)}>
                  {busy === s.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                  {busy === s.id ? "Reading…" : "Check now"}
                </button>
                <button className={quiet} onClick={() => toggle(s)}>
                  {s.is_active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {s.is_active ? "Pause" : "Resume"}
                </button>
              </div>
            </div>
          ))}
          {shown.length === 0 && <p className="px-4 py-10 text-center text-[12px] text-[var(--ad-text-tertiary)]">No source matches.</p>}
        </div>
      )}
      <p className="mt-3 text-[12px] text-[var(--ad-text-tertiary)]">Reading a whole portal takes up to two minutes, because we wait 15 seconds between pages as the universities ask.</p>
    </div>
  );
}

function AddSource({ onSaved }: { onSaved: () => void }) {
  const [find, setFind] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const [uni, setUni] = useState<Match | null>(null);
  const [form, setForm] = useState({ address: "", programme: "", level: "Master" as Level, season: "Autumn" as "Autumn" | "Spring", opens: "", closes: "", condition: "" });
  const [found, setFound] = useState<AdmissionWindow | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (uni || find.trim().length < 2) return;
    const t = setTimeout(() => ask<{ matches: Match[] }>({ find }).then((r) => setMatches(r.matches)).catch((e: Error) => setMessage(e.message)), 300);
    return () => clearTimeout(t);
  }, [find, uni]);

  const set = (patch: Partial<typeof form>) => { setForm((f) => ({ ...f, ...patch })); setFound(null); };
  const source = (): AdmissionSource => ({
    id: `${uni!.slug}:${form.level}:${form.season}`.toLowerCase(),
    kind: "page", university: uni!.slug, country: uni!.country, name: uni!.name, address: form.address.trim(), note: null,
    rules: [{
      programme: form.programme.trim(), level: form.level, season: form.season,
      opens: form.opens.trim() || null, closes: form.closes.trim() || null, condition: form.condition.trim() || null,
    }],
  });

  async function test() {
    setBusy(true); setMessage(null); setFound(null);
    try {
      const r = await ask<{ windows?: AdmissionWindow[]; problem?: string }>({ test: source() });
      if (r.windows?.[0]) setFound(r.windows[0]);
      else setMessage(r.problem ?? "No date was found.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "The test failed.");
    } finally { setBusy(false); }
  }

  async function save() {
    setBusy(true); setMessage(null);
    try {
      const row = source();
      const { data, error } = await staffSupabase.from("admission_sources").upsert(row).select("id");
      if (error || !data?.length) throw new Error(error?.message ?? "Only an admin can add a source.");
      await ask({ id: row.id });
      onSaved();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not save.");
    } finally { setBusy(false); }
  }

  const ready = uni && form.address && form.programme && `${form.opens}${form.closes}`.includes("{date}");
  return (
    <div className="admin-card mb-5 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="relative sm:col-span-2">
          <label className={label} htmlFor="adm-uni">University</label>
          <input id="adm-uni" className={input} placeholder="Start typing its name" value={uni ? `${uni.name}, ${uni.country}` : find} onChange={(e) => { setUni(null); setFind(e.target.value); }} />
          {!uni && matches.length > 0 && find.trim().length >= 2 && (
            <ul className="mt-1 rounded-lg border border-[var(--ad-border)] bg-[var(--ad-bg-raised)]">
              {matches.map((m) => (
                <li key={m.slug}>
                  <button className="w-full px-3 py-2 text-left text-[12px] text-[var(--ad-text)] hover:bg-[var(--ad-surface)]" onClick={() => { setUni(m); setMatches([]); }}>{m.name} <span className="text-[var(--ad-text-tertiary)]">{m.country}</span></button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <label className="sm:col-span-2"><span className={label}>Official page with the dates</span><input className={input} type="url" placeholder="https://" value={form.address} onChange={(e) => set({ address: e.target.value })} /></label>
        <label><span className={label}>What the dates are for</span><input className={input} placeholder="All English-taught Master's programmes" value={form.programme} onChange={(e) => set({ programme: e.target.value })} /></label>
        <div className="grid grid-cols-2 gap-4">
          <label><span className={label}>Level</span><select className={input} value={form.level} onChange={(e) => set({ level: e.target.value as Level })}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
          <label><span className={label}>Studies start in</span><select className={input} value={form.season} onChange={(e) => set({ season: e.target.value as "Autumn" | "Spring" })}><option>Autumn</option><option>Spring</option></select></label>
        </div>
        <label className="sm:col-span-2"><span className={label}>The sentence with the deadline. Copy it from the page and put {"{date}"} where the date is.</span><input className={input} placeholder="Application deadline for non-EU students: {date}" value={form.closes} onChange={(e) => set({ closes: e.target.value })} /></label>
        <label className="sm:col-span-2"><span className={label}>The sentence with the opening date, if the page has one</span><input className={input} placeholder="Applications open on {date}" value={form.opens} onChange={(e) => set({ opens: e.target.value })} /></label>
        <label className="sm:col-span-2"><span className={label}>Anything students must know about this deadline, optional</span><input className={input} value={form.condition} onChange={(e) => set({ condition: e.target.value })} /></label>
      </div>
      {message && <p className="mt-4 text-[12px] text-amber-400" role="alert">{message}</p>}
      {found && (
        <p className="mt-4 flex items-center gap-2 text-[12px] text-emerald-400" role="status">
          <Check className="h-4 w-4" /> Found for {found.intake}: {found.opens ? `opens ${longDate(found.opens)}, ` : ""}{found.closes ? `closes ${longDate(found.closes)}` : "no deadline"}. If that matches the page, save it.
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <button className={quiet} disabled={!ready || busy} onClick={test}>{busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Test</button>
        <button className={primary} disabled={!found || busy} onClick={save}>Save and publish</button>
      </div>
    </div>
  );
}
