export type Level = "Bachelor" | "Master" | "PhD";
export const LEVELS: Level[] = ["Bachelor", "Master", "PhD"];

/** One application window: a programme (or group of programmes) for one intake. */
export interface AdmissionWindow {
  id: string;
  /** Id of the source it was read from. */
  source: string;
  /** Slug of the university, or null when it applies to a whole country. */
  university: string | null;
  country: string;
  programme: string;
  level: Level;
  /** e.g. "Master's degree, full-time, 2 years" */
  detail: string | null;
  /** e.g. "Autumn 2027" */
  intake: string;
  /** ISO dates. Null means the university does not state it. */
  opens: string | null;
  closes: string | null;
  tuition: string | null;
  /** A condition on this window, in the university's own words. */
  condition: string | null;
  /** True when the university does not take applicants from Bangladesh for this intake. */
  barred: boolean;
  /** The official page this came from. */
  url: string;
  /** ISO date this window was last seen on the official site. */
  checked: string;
}

/** One rule for re-reading dates on an ordinary web page. See page-rule.ts. */
export interface PageRule {
  programme: string;
  level: Level;
  season: "Autumn" | "Spring";
  opens: string | null;
  closes: string | null;
  /** Where the page names the intake it is about, such as "{year} entry". */
  entry?: string | null;
  tuition?: string | null;
  condition?: string | null;
}

/**
 * Somewhere official the updater reads from: a portal, one page on a website, or
 * Common App's deadlines file, which covers its member colleges in the US.
 */
export interface AdmissionSource {
  id: string;
  kind: "portal" | "page" | "commonapp";
  /** Null for a national service, which covers every university in its country. */
  university: string | null;
  country: string;
  name: string;
  /** Portal host, or the address of the page. */
  address: string;
  rules: PageRule[];
  /** Something true of every date from this source, shown beside each one. */
  note: string | null;
}

/** Who can apply, read by a person from the official site. */
export interface AdmissionFacts {
  university: string;
  whoCanApply: string[];
  english: string | null;
  fee: string | null;
  scholarship: string | null;
  source: string;
  checked: string;
}

/** Something the updater noticed changing on an official site. */
export interface AdmissionChange {
  source: string;
  university: string | null;
  country: string;
  kind: "new" | "opens" | "closes" | "removed";
  programmes: number;
  /** The programme's name when only one changed. */
  programme: string | null;
  intake: string;
  before: string | null;
  after: string | null;
  seen: string;
}

/** "barred": the university is recruiting, but not from Bangladesh. */
export type Status = "open" | "soon" | "closed" | "barred";

/** Deadlines are European, so a day only ends when it ends there. */
export function todayInEurope(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(now);
}

export function statusOf(w: Pick<AdmissionWindow, "opens" | "closes" | "barred">, today: string): Status {
  if (w.barred) return "barred";
  if (w.closes && w.closes < today) return "closed";
  if (w.opens && w.opens > today) return "soon";
  // No dates at all means the portal takes applications and states no deadline.
  return "open";
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

/** Roughly when an intake's teaching starts, used to drop intakes that are over. */
export function intakeStart(intake: string): string {
  const [season, year] = intake.split(" ");
  return `${year}-${season === "Spring" ? "02" : "09"}-15`;
}

/** "the United States", "Hungary": a country's name as it reads inside a sentence. */
export function inSentence(country: string): string {
  return /^(United|Netherlands|Philippines|Czech Republic|Dominican Republic|Bahamas|Gambia|Maldives)/.test(country) ? `the ${country}` : country;
}

/** "1 May 2027". Fixed locale, so the server and every phone print the same. */
export function longDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
}
