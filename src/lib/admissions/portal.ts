// =============================================================================
// Reads every programme and its dates from a university's application portal.
//
// About 35 universities in our six countries run the same portal software
// (DreamApply), so one reader covers them all. The rules it keeps to:
//   - Only the public programme list, which the portals' robots.txt allows, with
//     the 15-second gap it asks for. Never a path it lists as off limits.
//   - It says what it is in the User-Agent. The portals block AI crawlers by
//     name; this is an ordinary program and must stay one.
//   - Deadlines depend on citizenship, and a portal guesses that from where the
//     request comes from. We set Bangladesh, then check the page agrees. If it
//     doesn't, nothing is returned: another country's deadline is worse than none.
// =============================================================================

import type { AdmissionWindow, Level } from "./types";

export const AGENT = "StudyDatesUpdater/1.0";
const GAP_MS = 15_000;
const MAX_PAGES = 12;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function plainText(html: string): string {
  return html
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ndash;|&mdash;/g, "-")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function portalDate(s: string | undefined): string | null {
  const m = /(\d{1,2}) ([A-Z][a-z]{2,8}) (\d{4})/.exec(s ?? "");
  const month = m ? MONTHS.indexOf(m[2].slice(0, 3)) + 1 : 0;
  return m && month ? `${m[3]}-${String(month).padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
}

function levelOf(kind: string): Level | null {
  // Not degrees a new applicant can start: "Undergraduate Transfer", "NonDegree_Post Graduate".
  if (/transfer|non.?degree|vocational|certificate|specialist/i.test(kind)) return null;
  if (/doctor|ph\.?d/i.test(kind)) return "PhD";
  if (/undergraduate|bachelor/i.test(kind)) return "Bachelor";
  if (/master|graduate|single|one-tier|integrated|long-cycle/i.test(kind)) return "Master";
  return null; // summer schools, language courses, preparatory years
}

/** Portals name intakes differently: "Fall semester 2027/28", "September 2027/28", "Academic year 2027/28". */
export function intakeOf(label: string): string | null {
  const m = /(20\d\d)(?:\s*[/–-]\s*(?:20)?(\d\d))?/.exec(label);
  if (!m) return null;
  if (!/spring|summer|february|january|march/i.test(label)) return `Autumn ${m[1]}`;
  return `Spring ${m[2] ? `20${m[2]}` : m[1]}`;
}

export type PortalWindow = Omit<AdmissionWindow, "source" | "university" | "country" | "checked"> & {
  /** The university's own website, on portals shared by several universities. */
  site: string | null;
};

export interface PortalPage {
  /** The citizenship the page was written for, e.g. "Bangladesh". */
  citizenship: string | null;
  pages: number;
  cards: number;
  windows: PortalWindow[];
}

/** Reads one page of a portal's programme list. English-taught degrees only. */
export function parsePortalPage(html: string, host: string): PortalPage {
  const cards = html.split('class="ui raised result segment"').slice(1);
  const windows: PortalWindow[] = [];

  for (const card of cards) {
    const link = /href="((?:\/\w+)?\/courses\/course\/(\d+)-[^"?#]*)"[^>]*>([\s\S]*?)<\/a>/.exec(card);
    // The left column names the faculty, the middle one describes the degree.
    const middle = Math.max(0, card.indexOf("seven wide"));
    const small = [...card.slice(middle).matchAll(/<small>([\s\S]*?)<\/small>/g)].map((m) => plainText(m[1]));
    const detail = small.find((s) => /(full|part)-time/i.test(s)) ?? small[0] ?? "";
    const level = levelOf(detail.split(",")[0]);
    const language = small.find((s) => /^study language/i.test(s)) ?? "";
    // Some portals list a "Scholarship" entry beside the degrees.
    if (!link || !level || !/english/i.test(language) || /^scholarship/i.test(plainText(link[3]))) continue;

    const tuition = small.find((s) => /^tuition fee/i.test(s))?.replace(/^tuition fee:?\s*|\s*more information$/gi, "") || null;
    const site = /<a href="(https?:\/\/[^"]+)" target="_blank"/.exec(card.slice(0, middle))?.[1] ?? null;
    const shared = { site, programme: plainText(link[3]), level, detail, tuition, url: `https://${host}${link[1]}` };
    const seen = new Set<string>();
    /** Intakes with a window for us, open or already over. */
    const ours = new Set<string>();
    const notOurs = new Map<string, PortalWindow>();
    for (const part of card.split("/application/new?course=").slice(1)) {
      const id = /intake=(\d+)/.exec(part)?.[1];
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const label = /class="ui small inverted inline label">([\s\S]*?)<\/span>/.exec(part)?.[1];
      const intake = intakeOf(plainText(label ?? ""));
      const body = plainText(part.slice(part.indexOf("</a>") + 4));
      if (!intake || /not be offered/i.test(body)) continue;
      const key = `${host}:${link[2]}:${id}`;
      if (/not applicable/i.test(body)) {
        const why = /not applicable\s*<\/div>\s*<div class="description">([\s\S]*?)<\/div>/i.exec(part)?.[1];
        notOurs.set(intake, { ...shared, id: key, intake, opens: null, closes: null, condition: plainText(why ?? "") || null, barred: true });
        continue;
      }
      ours.add(intake);
      if (/period has ended/i.test(body)) continue;
      const opens = portalDate(/Application start (\d{1,2} \w{3,9} \d{4})/.exec(body)?.[1]);
      const closes = portalDate(/Application deadline (\d{1,2} \w{3,9} \d{4})/.exec(body)?.[1]);
      // With no dates, only a working "Apply now" button says the intake is open.
      if (!opens && !closes && /apply button disabled/.test(part.slice(0, part.indexOf(">")))) continue;
      windows.push({
        ...shared,
        id: key,
        intake,
        opens,
        closes,
        condition: /((?:Only|This (?:call|procedure|intake) is) for [^.]*\.)/i.exec(body)?.[1] ?? null,
        barred: false,
      });
    }
    // "Not applicable" often just marks the EU call beside our own. It only means
    // we are shut out when the programme has nothing else for that intake.
    for (const [intake, w] of notOurs) if (!ours.has(intake)) windows.push(w);
  }

  return {
    citizenship: plainText(/<button[^>]*select-territory[^>]*>([\s\S]*?)<\/button>/.exec(html)?.[1] ?? "") || null,
    pages: Math.max(1, ...[...html.matchAll(/browse\/page\/(\d+)/g)].map((m) => Number(m[1]))),
    cards: cards.length,
    windows,
  };
}

/** Reads a whole portal as a citizen of Bangladesh. Throws rather than return doubtful dates. */
export async function readPortal(host: string): Promise<PortalWindow[]> {
  const base = `https://${host}`;
  const cookies = new Map<string, string>();
  const ask = async (path: string, init: RequestInit = {}) => {
    const res = await fetch(base + path, {
      ...init,
      headers: {
        "User-Agent": AGENT,
        "Accept-Language": "en",
        Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join("; "),
        ...init.headers,
      },
      signal: AbortSignal.timeout(30_000),
    });
    for (const c of res.headers.getSetCookie()) {
      const [name, ...value] = c.split(";")[0].split("=");
      cookies.set(name, value.join("="));
    }
    if (!res.ok) throw new Error(`The portal answered ${res.status}.`);
    return res.text();
  };
  let locale = "";
  const open = async (page: number): Promise<PortalPage> => {
    const html = await ask(`${locale}/courses/browse/page/${page}`);
    // Some portals start in their own language, which we can't read safely.
    if (!locale && !/<html[^>]*\slang="en/i.test(html)) {
      locale = "/en_GB";
      await wait(GAP_MS);
      return open(page);
    }
    return parsePortalPage(html, host);
  };
  const forUs = (p: PortalPage) => /bangladesh/i.test(p.citizenship ?? "");

  let current = await open(1);
  if (!forUs(current)) {
    // The same choice a visitor makes in the "select your citizenship" box.
    await wait(GAP_MS);
    await ask("/index/territory", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "X-Requested-With": "XMLHttpRequest" },
      body: "territory=BD",
    });
    await wait(GAP_MS);
    current = await open(1);
  }
  if (!current.cards) throw new Error("The programme list was empty, or its layout has changed.");

  const all: PortalWindow[] = [];
  const pages = Math.min(current.pages, MAX_PAGES);
  for (let page = 1; ; page++) {
    if (!forUs(current)) {
      throw new Error(`The dates shown were for "${current.citizenship ?? "an unknown country"}", not Bangladesh.`);
    }
    all.push(...current.windows);
    if (page >= pages) break;
    await wait(GAP_MS);
    current = await open(page + 1);
  }
  return [...new Map(all.map((w) => [w.id, w])).values()];
}
