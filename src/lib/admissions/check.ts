// =============================================================================
// Checks one official source and works out what changed since last time.
//
// A source either gives a full, believable answer or throws. The caller keeps
// the dates it already had and records the problem, so a broken page can never
// wipe good dates or publish bad ones.
// =============================================================================

import { readCommonApp } from "./commonapp";
import { hostOf, slugBySite, universityBySlug } from "./directory";
import { applyRange, applyRule, applyYear, intakeFor, readPage, resolveDates } from "./page-rule";
import { readPortal } from "./portal";
import { intakeStart, type AdmissionChange, type AdmissionSource, type AdmissionWindow } from "./types";

export async function checkSource(source: AdmissionSource, today: string): Promise<AdmissionWindow[]> {
  const shared = { source: source.id, university: source.university, country: source.country, checked: today };

  if (source.kind === "portal") {
    const found = await readPortal(source.address);
    return found.flatMap(({ site, ...w }) => {
      if ((w.closes ?? intakeStart(w.intake)) < today) return [];
      // A national portal lists many universities: file each under its own page.
      const university = source.university ?? (site && slugBySite(hostOf(site)));
      // Italian public tuition depends on family income, so portals there put an
      // application fee or a first instalment in the tuition box ("€30 one-time").
      const tuition = source.country === "Italy" ? null : w.tuition;
      const condition = [source.note, w.condition].filter(Boolean).join(" ") || null;
      return university ? [{ ...w, ...shared, university, tuition, condition }] : [];
    });
  }

  if (source.kind === "commonapp") {
    const { entry, rounds } = await readCommonApp(source.address);
    return rounds.flatMap((r) => {
      const university = slugBySite(r.website);
      // A finished early round is history. A finished regular round is an answer.
      if (!university || (r.early && r.closes && r.closes < today)) return [];
      const fee = r.fee === "$0" ? "No application fee for international students." : r.fee && `The application fee for international students is ${r.fee}.`;
      return [{
        ...shared,
        id: `${source.id}:${university}:${r.round.replace(/ /g, "-")}`,
        university,
        country: universityBySlug(university)!.country,
        programme: `Bachelor's degrees through Common App, ${r.round}`,
        level: "Bachelor" as const,
        detail: null,
        intake: `Autumn ${entry}`,
        opens: null,
        closes: r.closes,
        tuition: null,
        condition: [r.binding && "Early decision is binding: if you're offered a place, you agree to take it.", fee, r.english && `Accepts ${r.english}.`, source.note].filter(Boolean).join(" "),
        barred: false,
        url: source.address,
      }];
    });
  }

  const text = await readPage(source.address);
  return source.rules.map((rule, i) => {
    const range = rule.closes?.includes("{range}") ? applyRange(text, rule.closes) : null;
    const opens = range?.opens ?? (rule.opens ? applyRule(text, rule.opens) : null);
    const closes = range?.closes ?? (rule.closes ? applyRule(text, rule.closes) : null);
    if ((rule.opens && !opens) || (rule.closes && !closes)) {
      throw new Error(`The page no longer says "${(!closes && rule.closes) || rule.opens}".`);
    }
    const year = rule.entry ? applyYear(text, rule.entry) : null;
    if (rule.entry && !year) throw new Error(`The page no longer says "${rule.entry}".`);
    const dates = resolveDates(opens, closes, today, year ? intakeStart(`${rule.season} ${year}`) : null);
    const anchor = dates.closes ?? dates.opens;
    if (!anchor) throw new Error("The rule has no date to look for.");
    if (dates.opens && dates.closes && dates.opens > dates.closes) {
      throw new Error(`The page gives an opening date (${dates.opens}) after its deadline (${dates.closes}).`);
    }
    return {
      ...shared,
      id: `${source.id}:${i}`,
      programme: rule.programme,
      level: rule.level,
      detail: null,
      intake: year ? `${rule.season} ${year}` : intakeFor(rule.season, anchor),
      ...dates,
      tuition: rule.tuition ?? null,
      condition: rule.condition ?? null,
      barred: false,
      url: source.address,
    };
  });
}

/** Lists differences, folding "42 programmes moved from X to Y" into one line. */
export function whatChanged(before: AdmissionWindow[], after: AdmissionWindow[], today: string): AdmissionChange[] {
  const old = new Map(before.map((w) => [w.id, w]));
  const now = new Set(after.map((w) => w.id));
  const lines = new Map<string, AdmissionChange>();
  const add = (w: AdmissionWindow, kind: AdmissionChange["kind"], from: string | null, to: string | null) => {
    // One source can cover hundreds of universities, so each gets its own line.
    const key = [kind, w.university, w.intake, from, to].join("|");
    const line = lines.get(key);
    if (line) {
      line.programmes += 1;
      line.programme = null;
    } else {
      lines.set(key, {
        source: w.source, university: w.university, country: w.country,
        kind, programmes: 1, programme: w.programme, intake: w.intake, before: from, after: to, seen: today,
      });
    }
  };
  for (const w of after) {
    const was = old.get(w.id);
    if (!was) add(w, "new", null, w.closes);
    else {
      if (was.closes !== w.closes) add(w, "closes", was.closes, w.closes);
      if (was.opens !== w.opens) add(w, "opens", was.opens, w.opens);
    }
  }
  // A window that simply ran out is not news. One that vanished early is.
  for (const w of before) if (!now.has(w.id) && (!w.closes || w.closes >= today)) add(w, "removed", w.closes, null);
  return [...lines.values()];
}
