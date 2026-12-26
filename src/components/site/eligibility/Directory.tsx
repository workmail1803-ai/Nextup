"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import {
  BROAD_FIELDS, COUNTRY_BANDS, DIRECTORY, DIRECTORY_COUNTRIES, DIRECTORY_TOTAL, ieltsValue, tuitionFloor,
  type DirectoryUniversity,
} from "@/lib/eligibility/universities";
import { getCountryGuide } from "@/lib/eligibility/country-guides";
import { slugOf } from "@/lib/admissions/directory";

const FIRST = 10;
const STEP = 30;
const DETAILED = DIRECTORY.filter((u) => u.curated).length;
const TUITION = [3000, 6000, 12000];
const IELTS = ["5.5", "6.0", "6.5"];
const ON_SITE = "On its website";

// Fixed locale: the server and a phone set to Bangla must print the same digits.
const num = (n: number) => n.toLocaleString("en-US");
const euro = (n: number) => `€${num(n)}`;

function tuitionText(u: DirectoryUniversity) {
  const band = COUNTRY_BANDS[u.country];
  const min = u.tuitionMin ?? band?.tuitionMin;
  const max = u.tuitionMax ?? band?.tuitionMax;
  if (min === undefined || max === undefined) return ON_SITE;
  return min === max ? euro(min) : `${euro(min)} to ${euro(max)}`;
}

// Autumn and spring start in these months in Italy and Lithuania. Elsewhere the
// months differ, so the season is all we can say.
const MONTHS: Record<string, string> = { Fall: "September", Spring: "February" };
const SEASONS: Record<string, string> = { Fall: "Autumn", Spring: "Spring" };
function intakeText(u: DirectoryUniversity) {
  if (!u.intakes?.length) return ON_SITE;
  const names = u.country === "Italy" || u.country === "Lithuania" ? MONTHS : SEASONS;
  return u.intakes.map((i) => names[i] ?? i).join(", ");
}

function CountryProcess({ country }: { country: string }) {
  const guide = getCountryGuide(country);
  if (!guide) return null;
  // Tuition and living costs are left out: the Destinations page is the one
  // place that states them, so the site can't give two answers.
  const facts = guide.facts.filter((f) => !/tuition|living/i.test(f.label));
  return (
    <details className="sx-more mt-6">
      <summary>How the visa process works for {guide.country}</summary>
      <div className="sx-two pb-4 pt-5">
        <ol className="grid list-decimal content-start gap-2 pl-6">
          {guide.steps.map((s) => <li key={s}>{s}</li>)}
        </ol>
        <div>
          <dl className="border-b-2 border-ink">
            <div className="sx-rule flex justify-between gap-6 py-3">
              <dt>Visa</dt><dd className="text-right font-bold">{guide.visa}</dd>
            </div>
            {facts.map((f) => (
              <div key={f.label} className="sx-rule flex justify-between gap-6 py-3">
                <dt>{f.label}</dt><dd className="text-right font-bold">{f.value}</dd>
              </div>
            ))}
          </dl>
          {guide.scholarship && <p className="mt-5">{guide.scholarship}</p>}
          <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1">
            <span>Official sources:</span>
            {guide.sources.map((s) => (
              <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="sx-link">{s.label}</a>
            ))}
          </p>
        </div>
      </div>
    </details>
  );
}

function Row({ u }: { u: DirectoryUniversity }) {
  // Without its own figures a university gets its country's, and says so.
  const typical = !u.curated && COUNTRY_BANDS[u.country] !== undefined;
  const score = ieltsValue(u)?.toFixed(1);
  const about = [u.city, u.type?.toLowerCase(), u.language && `taught in ${u.language.replace(/ & /g, " and ")}`].filter(Boolean);
  return (
    <tr>
      <th scope="row" className="sx-full font-normal">
        <Link
          href={`/universities/${slugOf(u)}`}
          prefetch={false}
          className="text-[22px] font-extrabold leading-tight hover:underline hover:underline-offset-4"
        >
          {u.name}
        </Link>
        {about.length > 0 && <span className="sx-small sx-muted mt-1 block">{about.join(", ")}</span>}
        {(u.scholarship ?? u.note) && (
          <span className="sx-small sx-muted block">
            {u.scholarship && "Scholarship: "}
            {(u.scholarship ?? u.note)?.replace(" — ", ", ")}
          </span>
        )}
      </th>
      <td data-label="Country">{u.country}</td>
      <td data-label="Tuition a year">
        <b>{tuitionText(u)}</b>
        {typical && <span className="sx-small sx-muted block">typical for {u.country}</span>}
      </td>
      <td data-label="IELTS from">{score ? `${typical ? "About " : ""}${score}` : ON_SITE}</td>
      <td data-label="Intake">{intakeText(u)}</td>
    </tr>
  );
}

export default function Directory({ country, onCountryChange }: { country: string; onCountryChange: (country: string) => void }) {
  const [query, setQuery] = useState("");
  const [field, setField] = useState("all");
  const [tuition, setTuition] = useState("all");
  const [ielts, setIelts] = useState("all");
  const search = useDeferredValue(query.trim().toLowerCase());

  // "Show more" belongs to one set of filters, so changing any of them starts again.
  const view = [search, country, field, tuition, ielts].join("|");
  const [more, setMore] = useState({ view, pages: 1 });
  const pages = more.view === view ? more.pages : 1;

  const found = useMemo(
    () =>
      DIRECTORY.filter((u) => {
        if (country !== "all" && u.country !== country) return false;
        if (field !== "all" && !u.fields?.includes(field)) return false;
        if (tuition !== "all" && (tuitionFloor(u) ?? Infinity) > Number(tuition)) return false;
        if (ielts !== "all" && (ieltsValue(u) ?? Infinity) > Number(ielts)) return false;
        return !search || `${u.name} ${u.country}`.toLowerCase().includes(search);
      }),
    [search, country, field, tuition, ielts],
  );
  const rows = found.slice(0, FIRST + (pages - 1) * STEP);
  const filtered = found.length !== DIRECTORY.length;

  return (
    <section id="universities" className="scroll-mt-4">
      <div className="sx-wrap sx-sec">
        <h2 className="sx-h2 max-w-[20ch]">Or browse {num(DIRECTORY_TOTAL)} universities yourself</h2>

        <div className="mt-8 grid grid-cols-2 gap-5 lg:grid-cols-[1.6fr_repeat(4,minmax(0,1fr))]">
          <label className="sx-field col-span-2 lg:col-span-1">
            Search
            <input className="sx-input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or country" />
          </label>
          <label className="sx-field">
            Country
            <select className="sx-input" value={country} onChange={(e) => onCountryChange(e.target.value)}>
              <option value="all">All countries</option>
              {DIRECTORY_COUNTRIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="sx-field">
            Subject
            <select className="sx-input" value={field} onChange={(e) => setField(e.target.value)}>
              <option value="all">Any subject</option>
              {BROAD_FIELDS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
            </select>
          </label>
          <label className="sx-field">
            Tuition
            <select className="sx-input" value={tuition} onChange={(e) => setTuition(e.target.value)}>
              <option value="all">Any tuition</option>
              {TUITION.map((t) => <option key={t} value={t}>From {euro(t)} or less</option>)}
            </select>
          </label>
          <label className="sx-field">
            IELTS
            <select className="sx-input" value={ielts} onChange={(e) => setIelts(e.target.value)}>
              <option value="all">Any score</option>
              {IELTS.map((s) => <option key={s} value={s}>{s} or less</option>)}
            </select>
          </label>
        </div>

        <CountryProcess country={country} />

        <p className="mb-2 mt-8 font-bold" role="status">
          {filtered && (
            <>
              {num(found.length)} {found.length === 1 ? "university" : "universities"}
              {country !== "all" && ` in ${country}`}
              {field !== "all" && `. Subjects are only listed for the ${DETAILED} we have detailed figures for.`}
            </>
          )}
        </p>

        {rows.length > 0 ? (
          <table className="sx-table">
            <caption className="sr-only">Universities, with typical tuition, IELTS score and intake</caption>
            <thead>
              <tr>
                <th scope="col" className="w-[38%]">University</th>
                <th scope="col" className="w-[14%]">Country</th>
                <th scope="col" className="w-[19%]">Tuition a year</th>
                <th scope="col" className="w-[11%]">IELTS from</th>
                <th scope="col">Intake</th>
              </tr>
            </thead>
            <tbody>{rows.map((u) => <Row key={u.id} u={u} />)}</tbody>
          </table>
        ) : (
          <p className="sx-lead border-y-2 border-ink py-8">Nothing matches. Clear the search or widen a filter.</p>
        )}

        <p className="sx-small sx-muted mt-4 max-w-[62ch]">
          Tap a name for its application dates and official website. We have detailed figures for {DETAILED} universities, mostly in
          Italy and Lithuania. For the rest, tuition and IELTS are typical for the country, so check them there.
        </p>

        {found.length > rows.length && (
          <button type="button" className="sx-btn sx-btn-o mt-6" onClick={() => setMore({ view, pages: pages + 1 })}>
            Show more universities
          </button>
        )}
      </div>
    </section>
  );
}
