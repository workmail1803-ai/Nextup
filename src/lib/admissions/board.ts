import { ALL_SLUGS, slugOf } from "./directory";
import type { Admissions } from "./store";
import { statusOf, type AdmissionWindow, type Level, type Status } from "./types";

/** "none": we have no confirmed date for this university. */
export type BoardStatus = Status | "none";

export interface BoardRow {
  /** Null for a row standing for every university in a country. */
  slug: string | null;
  name: string;
  country: string;
  status: BoardStatus;
  /** Programmes this status is about, or null when one date covers all of them. */
  programmes: number | null;
  /** One date for the whole country, not this university's own. */
  national: boolean;
  /** The shared service these dates come from, such as UCAS or Common App. */
  service: string | null;
  levels: Level[];
  intake: string | null;
  opens: string | null;
  /** The nearest deadline among those programmes. */
  closes: string | null;
  /** Later deadlines exist beyond `closes`. */
  varies: boolean;
  /** We read its official site every day, even when nothing is open there. */
  watched: boolean;
}

export interface BoardFilter {
  status: BoardStatus | "all";
  country: string | null;
  level: Level | null;
  query: string;
}

const RANK: Record<BoardStatus, number> = { open: 0, soon: 1, barred: 2, closed: 3, none: 4 };
const first = (dates: (string | null)[]) => dates.filter((d): d is string => d !== null).sort()[0] ?? null;

function summarise(slug: string, name: string, country: string, windows: AdmissionWindow[], services: Map<string, string>, today: string): BoardRow {
  const by = (s: Status) => windows.filter((w) => statusOf(w, today) === s);
  const status: BoardStatus = by("open").length ? "open" : by("soon").length ? "soon" : by("barred").length ? "barred" : by("closed").length ? "closed" : "none";
  const about = status === "none" ? [] : by(status);
  const closes = about.map((w) => w.closes);
  // The nearest thing a student can act on: a deadline if open, an opening if not.
  const nearest = status === "soon" ? about.filter((w) => w.opens === first(about.map((x) => x.opens))) : about.filter((w) => w.closes === first(closes));
  const lead = nearest[0] ?? about[0];
  return {
    slug, name, country, status,
    // Only portals list programmes one by one, each with its details.
    programmes: about.some((w) => w.detail === null) ? null : new Set(about.map((w) => `${w.programme}|${w.level}`)).size,
    national: about.length > 0 && about.every((w) => w.university === null),
    service: about.length > 0 && about.every((w) => services.has(w.source)) ? services.get((about.find((w) => w.university === null) ?? about[0]).source)! : null,
    levels: [...new Set(about.map((w) => w.level))].sort(),
    intake: lead?.intake ?? null,
    opens: status === "soon" ? first(about.map((w) => w.opens)) : (lead?.opens ?? null),
    closes: status === "soon" ? (lead?.closes ?? null) : first(closes),
    varies: new Set(closes).size > 1,
    watched: false,
  };
}

/** A university's own dates, plus its country's unless it has its own line there. */
export function withNational(own: AdmissionWindow[], national: AdmissionWindow[]): AdmissionWindow[] {
  return [...own, ...national.filter((n) => !own.some((w) => w.source.startsWith(`${n.source}:`)))];
}

/** Every university in the directory, each reduced to the one line that matters most today. */
export function buildBoard(data: Admissions, filter: BoardFilter, today: string) {
  const own = new Map<string, AdmissionWindow[]>();
  const national = new Map<string, AdmissionWindow[]>();
  for (const w of data.windows) {
    if (filter.level && w.level !== filter.level) continue;
    const map = w.university ? own : national;
    const key = w.university ?? w.country;
    const list = map.get(key);
    if (list) list.push(w);
    else map.set(key, [w]);
  }

  const watched = new Set(data.sources.filter((s) => s.university && s.last_ok_at).map((s) => s.university));
  const words = filter.query.trim().toLowerCase();
  // Portals list their own programmes. Other shared sources, like UCAS or Common
  // App, cover hundreds of universities: one line each, unless someone is looking.
  const shared = data.sources.filter((s) => s.university === null && s.kind !== "portal");
  const services = new Map(shared.map((s) => [s.id, s.name]));
  const home = new Set(shared.map((s) => `${s.country}, through ${s.name}`));
  const fold = !filter.country && !words && filter.status !== "all";
  const folded = new Map<string, BoardRow>();
  const counts: Record<BoardStatus | "all", number> = { open: 0, soon: 0, barred: 0, closed: 0, none: 0, all: 0 };
  const rows: BoardRow[] = [];
  for (const u of ALL_SLUGS.values()) {
    if (filter.country && u.country !== filter.country) continue;
    const slug = slugOf(u);
    let windows = withNational(own.get(slug) ?? [], national.get(u.country) ?? []);
    if (words && !`${u.name} ${u.country} ${u.city ?? ""}`.toLowerCase().includes(words)) {
      windows = windows.filter((w) => w.programme.toLowerCase().includes(words));
      if (!windows.length) continue;
    }
    const row = summarise(slug, u.name, u.country, windows, services, today);
    counts[row.status] += 1;
    counts.all += 1;
    if (filter.status !== "all" && row.status !== filter.status) continue;
    const key = `${u.country}, through ${row.service}`;
    if (fold && home.has(key)) {
      const line = folded.get(key);
      if (!line) folded.set(key, { ...row, slug: null, name: key, programmes: null });
      else {
        if (line.closes !== row.closes) line.varies = true;
        line.closes = first([line.closes, row.closes]);
        line.opens = first([line.opens, row.opens]);
        line.levels = [...new Set([...line.levels, ...row.levels])].sort();
      }
    } else rows.push({ ...row, watched: watched.has(slug) });
  }
  rows.push(...folded.values());

  const date = (r: BoardRow) => (r.status === "soon" ? r.opens : r.closes) ?? "9999";
  rows.sort((a, b) => RANK[a.status] - RANK[b.status] || date(a).localeCompare(date(b)) || a.name.localeCompare(b.name));
  return { rows, counts };
}
