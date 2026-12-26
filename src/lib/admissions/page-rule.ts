// =============================================================================
// Re-reads one date on an ordinary official web page.
//
// A rule is the university's own sentence with {date} where the date sits:
//     for September 2027 intake (all programs): {date}
// "..." stands for a short stretch of text that may change, and {year} for a
// year. {range} reads "7-21 January 2027" as an opening and a closing date.
// If the sentence is no longer on the page the rule finds nothing, and the
// updater reports a problem. It never guesses.
// =============================================================================

import { AGENT, plainText } from "./portal";

const NAMES: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, mär: 3, apr: 4, may: 5, mai: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, dez: 12,
};
const MONTH = "(?:jan|feb|mar|mär|apr|may|mai|jun|jul|aug|sep|oct|okt|nov|dec|dez)[a-zä]*";
const DATE = `(\\d{1,2}(?:st|nd|rd|th|\\.)?\\s+(?:of\\s+)?${MONTH}\\.?(?:,?\\s+20\\d\\d)?|${MONTH}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+20\\d\\d)?|20\\d\\d-\\d\\d-\\d\\d)`;

export interface FoundDate {
  month: number;
  day: number;
  /** Null when the page gives a yearly date such as "1 February". */
  year: number | null;
}

export function parseDate(s: string): FoundDate | null {
  const iso = /^(20\d\d)-(\d\d)-(\d\d)$/.exec(s.trim());
  if (iso) return { year: Number(iso[1]), month: Number(iso[2]), day: Number(iso[3]) };
  const name = /[a-zä]{3,}/gi.exec(s.replace(/\b(\d{1,2})(st|nd|rd|th)\b/i, "$1").replace(/\bof\b/i, ""));
  const month = name ? NAMES[name[0].slice(0, 3).toLowerCase()] : undefined;
  const year = /\b(20\d\d)\b/.exec(s)?.[1];
  const day = /\b(\d{1,2})(?!\d)/.exec(s.replace(/\b20\d\d\b/, ""))?.[1];
  if (!month || !day || Number(day) > 31) return null;
  return { month, day: Number(day), year: year ? Number(year) : null };
}

const RANGE = `(\\d{1,2})\\s*(?:[–—-]|to|until)\\s*(\\d{1,2}\\.?\\s+${MONTH}\\.?(?:,?\\s+20\\d\\d)?)`;

function find(pageText: string, rule: string, captureYear = false): RegExpExecArray | null {
  const pattern = rule
    .trim()
    .split(/(\{date\}|\{range\}|\{year\}|\.\.\.)/)
    .map((part) => {
      if (part === "{date}") return DATE;
      if (part === "{range}") return RANGE;
      if (part === "{year}") return captureYear ? "(20\\d\\d)" : "20\\d\\d";
      if (part === "...") return "[\\s\\S]{0,160}?";
      return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    })
    .join("");
  return new RegExp(pattern, "i").exec(pageText);
}

/** Finds the date a rule points at in a page's text, or null. */
export function applyRule(pageText: string, rule: string): FoundDate | null {
  const m = find(pageText, rule);
  return m ? parseDate(m[1]) : null;
}

/** Finds the year a "{year}" stands on, or null. */
export function applyYear(pageText: string, rule: string): number | null {
  const m = find(pageText, rule, true);
  return m ? Number(m[1]) : null;
}

/** Finds a "{range}" and returns its two ends. */
export function applyRange(pageText: string, rule: string): { opens: FoundDate; closes: FoundDate } | null {
  const m = find(pageText, rule);
  const closes = m ? parseDate(m[2]) : null;
  return closes ? { opens: { ...closes, day: Number(m![1]) }, closes } : null;
}

const iso = (d: FoundDate, year: number) => `${year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;

/**
 * Turns what the page says into two dates. A yearly deadline means its next
 * occurrence, and a yearly opening means the last one before that deadline.
 * When the page names its intake, the deadline is the last one before that intake.
 */
export function resolveDates(opens: FoundDate | null, closes: FoundDate | null, today: string, start: string | null = null) {
  if (start) {
    const lastBefore = (d: FoundDate | null, limit: string) => {
      if (!d) return null;
      const y = Number(limit.slice(0, 4));
      return iso(d, d.year ?? (iso(d, y) < limit ? y : y - 1));
    };
    const deadline = lastBefore(closes, start);
    return { opens: lastBefore(opens, deadline ?? start), closes: deadline };
  }
  const year = Number(today.slice(0, 4));
  let close: string | null = null;
  if (closes) close = closes.year ? iso(closes, closes.year) : iso(closes, year) >= today ? iso(closes, year) : iso(closes, year + 1);
  let open: string | null = null;
  if (opens?.year) open = iso(opens, opens.year);
  else if (opens && close) {
    const y = Number(close.slice(0, 4));
    open = iso(opens, y) < close ? iso(opens, y) : iso(opens, y - 1);
  } else if (opens) open = iso(opens, year);
  return { opens: open, closes: close };
}

/** The intake a deadline belongs to: one in October is for the following autumn. */
export function intakeFor(season: "Autumn" | "Spring", date: string): string {
  const year = Number(date.slice(0, 4));
  return `${season} ${Number(date.slice(5, 7)) > (season === "Spring" ? 5 : 8) ? year + 1 : year}`;
}

export async function readPage(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": AGENT, "Accept-Language": "en" },
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`The page answered ${res.status}.`);
  return plainText(await res.text());
}
