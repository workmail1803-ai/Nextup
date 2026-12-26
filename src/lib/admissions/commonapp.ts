// =============================================================================
// Reads Common App's "First-year deadlines, fees and requirements" file: one PDF,
// updated through the season, covering every member college. Its robots.txt allows
// automated readers.
//
// The PDF is a printed table, so each value is placed by the column it sits
// under, using the header's own positions. If the header or most of the colleges
// can't be found the layout has changed, and nothing is returned.
// =============================================================================

import { getDocumentProxy } from "unpdf";
import { AGENT } from "./portal";
import websites from "./commonapp-websites.json";

const SITES: Record<string, string> = websites;
const ROUNDS = { ED: "early decision", EDII: "early decision II", EA: "early action", EAII: "early action II", REA: "restrictive early action", Rolling: "regular decision" } as const;
type Column = keyof typeof ROUNDS;
const TESTS: Record<string, string> = { C: "Cambridge English", D: "Duolingo", I: "IELTS", P: "PTE Academic", T: "TOEFL" };

interface Cell {
  text: string;
  y: number;
  /** Horizontal middle, which is what lines up with a column. */
  middle: number;
}

export interface CollegeRound {
  website: string;
  round: string;
  /** Null for rolling admission, which has no single deadline. */
  closes: string | null;
  early: boolean;
  binding: boolean;
  fee: string | null;
  english: string | null;
}

function isoDate(s: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(20\d\d)$/.exec(s);
  return m ? `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` : null;
}

const or = (items: string[]) => new Intl.ListFormat("en-GB", { type: "disjunction" }).format(items);

export async function readCommonApp(address: string): Promise<{ entry: number; colleges: number; rounds: CollegeRound[] }> {
  const res = await fetch(address, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(40_000) });
  if (!res.ok) throw new Error(`The deadlines file answered ${res.status}.`);
  const pdf = await getDocumentProxy(new Uint8Array(await res.arrayBuffer()));

  const columns = new Map<string, number>();
  const rounds: CollegeRound[] = [];
  let entry = 0;
  let colleges = 0;

  for (let n = 1; n <= pdf.numPages; n++) {
    const { items } = await (await pdf.getPage(n)).getTextContent();
    const cells: Cell[] = items.flatMap((i) =>
      "str" in i && i.str.trim() ? [{ text: i.str.trim(), y: i.transform[5], middle: i.transform[4] + i.width / 2 }] : [],
    );
    // Each college has exactly one "Coed", "Women" or "Men", in the second column.
    const marks = cells.filter((c) => c.middle > 78 && c.middle < 112 && /^(Coed|Women|Men|Coordinate)/.test(c.text));
    if (n === 1) {
      const top = Math.max(...marks.map((m) => m.y)) + 10;
      for (const c of cells) if (c.y > top && (c.text in ROUNDS || c.text === "Int'l" || c.text === "proficiency")) columns.set(c.text, c.middle);
      const season = cells.map((c) => /^20(\d\d)-(\d\d)\b/.exec(c.text)).find(Boolean);
      entry = season ? 2000 + Number(season[2]) : 0;
      if (columns.size < 8 || !entry) throw new Error("The deadlines file has a new layout.");
    }
    for (const mark of marks) {
      const row = cells.filter((c) => c !== mark && Math.abs(c.y - mark.y) < 10.5);
      const name = row.filter((c) => c.middle < 80).sort((a, b) => b.y - a.y || a.middle - b.middle).map((c) => c.text).join(" ");
      colleges += 1;
      const website = SITES[name];
      if (!website) continue;
      const under = (label: string) => row.filter((c) => Math.abs(c.middle - columns.get(label)!) < 14).map((c) => c.text);
      const fee = under("Int'l").find((t) => /^\$\d/.test(t)) ?? null;
      const codes = under("proficiency").join(" ").split(/\s+or\s+/).flatMap((c) => TESTS[c] ?? []);
      for (const column of Object.keys(ROUNDS) as Column[]) {
        // Dates are wider than their headers, so take whichever column is nearest.
        const cell = row.find((c) => (isoDate(c.text) || /^rolling/i.test(c.text)) && nearest(columns, c.middle) === column);
        if (!cell) continue;
        rounds.push({
          website,
          round: isoDate(cell.text) ? ROUNDS[column] : "rolling admission",
          closes: isoDate(cell.text),
          early: column !== "Rolling",
          binding: column.startsWith("ED"),
          fee,
          english: codes.length ? or(codes) : null,
        });
      }
    }
  }
  if (colleges < 800) throw new Error(`Only ${colleges} colleges were found, so the file's layout has probably changed.`);
  return { entry, colleges, rounds };
}

function nearest(columns: Map<string, number>, x: number): string {
  return Object.keys(ROUNDS).reduce((best, c) => (Math.abs(columns.get(c)! - x) < Math.abs(columns.get(best)! - x) ? c : best));
}
