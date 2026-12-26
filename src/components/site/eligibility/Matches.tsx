"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { PROGRAMS } from "@/lib/eligibility/catalog";
import type { ApplicantProfile, EvaluationResult, ProgramMatch } from "@/lib/eligibility/types";

const COMPUTING = ["computer-science", "software-engineering", "data-science"];
const list = (items: string[]) => new Intl.ListFormat("en-GB", { type: "conjunction" }).format(items);
const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

function headline(r: EvaluationResult, assessed: number, unknown: string[]) {
  if (r.eligible.length) return `You meet the requirements for ${count(r.eligible.length, "programme")}.`;
  if (r.conditional.length) return `${count(r.conditional.length, "programme")} within your reach.`;
  if (r.pathway.length) return "No direct match yet, but there's a route.";
  if (!assessed && unknown.length) return `We can't check ${list(unknown)} automatically yet.`;
  return "Nothing on our list fits yet.";
}

function Programme({ match }: { match: ProgramMatch }) {
  const { program: p, reasons, pathway } = match;
  const meets = reasons.filter((r) => r.kind === "pass");
  const todo = reasons.filter((r) => r.kind !== "pass");
  return (
    <article className="sx-country !gap-y-5 !py-8">
      <div>
        <h4 className="text-[23px] font-extrabold leading-tight">{p.programName}</h4>
        <p className="mt-2">{[p.university, p.city === p.country ? null : p.city, p.country].filter(Boolean).join(", ")}</p>
      </div>
      <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
        <dl className="grid content-start gap-4">
          <div><dt className="sx-small">Tuition</dt><dd className="font-bold">{p.tuition}</dd></div>
          {p.deadline && <div><dt className="sx-small">Applications</dt><dd className="font-bold">{p.deadline}</dd></div>}
          {p.scholarship && <div><dt className="sx-small">Scholarship</dt><dd className="font-bold">{p.scholarship}</dd></div>}
        </dl>
        <div className="grid content-start gap-4">
          {todo.length > 0 && (
            <div>
              <p className="font-bold">Still to sort out</p>
              <ul className="list-disc pl-5">{todo.map((r) => <li key={r.label}>{r.label}</li>)}</ul>
            </div>
          )}
          {pathway && <p><strong>A route in:</strong> {pathway}</p>}
          {meets.length > 0 && (
            <div>
              <p className="font-bold">You already have</p>
              <ul className="list-disc pl-5">{meets.map((r) => <li key={r.label}>{r.label}</li>)}</ul>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function Group({ title, note, matches }: { title: string; note: string; matches: ProgramMatch[] }) {
  if (!matches.length) return null;
  return (
    <div className="mt-14">
      <h3 className="sx-h3">{title}</h3>
      <p className="mb-6 mt-2">{note}</p>
      <div className="sx-rows">
        {matches.map((m) => <Programme key={m.program.id} match={m} />)}
      </div>
    </div>
  );
}

/** How the applicant's results read in other grading systems. */
function Converted({ result }: { result: EvaluationResult }) {
  const s = result.summary;
  const rows: [string, string][] = [];
  if (s.usGpa !== null) rows.push(["US GPA, about", `${s.usGpa.toFixed(2)} of 4.0`]);
  if (s.germanGrade !== null) rows.push(["German grade, about", s.germanGrade.toFixed(2)]);
  if (s.ukClass) rows.push(["UK class", s.ukClass]);
  if (s.anabinStatus !== "N/A") rows.push(["Your university in Germany's Anabin list", s.anabinStatus]);
  if (s.noosrSection) rows.push(["Your university in Australia's rating", `Section ${s.noosrSection}`]);
  if (!rows.length) return null;
  return (
    <div className="mt-10 border-y-2 border-ink py-6">
      <h3 className="mb-4 font-bold">How your results read abroad</h3>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-col">
            <dt className="sx-small">{label}</dt>
            <dd className="mt-auto pt-1 text-[20px] font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function Matches({
  profile, result, onShowCountry,
}: {
  profile: ApplicantProfile;
  result: EvaluationResult;
  onShowCountry: (country: string) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.scrollIntoView({ block: "start" });
    heading.current?.focus({ preventScroll: true });
  }, [result]);

  const level = `${profile.studyLevel}'s`;
  const chosen = profile.preferredCountries ?? [];
  // A country with no programmes on file is "we don't know", never "you don't qualify".
  const unknown = chosen.filter((c) => !PROGRAMS.some((p) => p.country === c && p.degreeLevel === profile.studyLevel));
  const known = chosen.filter((c) => !unknown.includes(c));
  const matched = result.eligible.length + result.conditional.length + result.pathway.length;
  const assessed = matched + result.notEligibleCount;

  // The list is nearly all computing so far. Say so, or a Business graduate reads
  // "nothing fits" as "Italy won't have me". This drops out as the list grows.
  const atLevel = PROGRAMS.filter((p) => p.degreeLevel === profile.studyLevel);
  const mostlyComputing = atLevel.filter((p) => COMPUTING.includes(p.field)).length * 2 > atLevel.length;
  const browse = matched ? unknown : chosen;

  return (
    <section>
      <div className="sx-wrap sx-sec">
        <h2 ref={heading} tabIndex={-1} className="sx-h2 max-w-[20ch] scroll-mt-10 !outline-none">
          {headline(result, assessed, unknown)}
        </h2>
        {assessed > 0 && (
          <p className="sx-lead mt-6">
            We compared your results with {assessed === 1 ? `the one ${level} programme` : `the ${assessed} ${level} programmes`}
            {known.length > 0 && ` in ${list(known)}`} whose entry requirements we have on file
            {mostlyComputing && assessed > 1 && ", mostly in computing"}.
            {result.notEligibleCount > 0 &&
              ` ${assessed === 1 ? "It needs" : `${result.notEligibleCount} ${result.notEligibleCount === 1 ? "needs" : "need"}`} a different degree background.`}
          </p>
        )}

        {(unknown.length > 0 || !matched) && (
          <div className="mt-8 max-w-[760px] border-2 border-ink p-6">
            <p>
              {unknown.length > 0 && (
                <>
                  We don&apos;t have {level} entry requirements on file for <strong>{list(unknown)}</strong> yet, so this
                  check can&apos;t say yes or no there.{" "}
                </>
              )}
              {!matched && assessed > 0 && (
                <>Our list is still short{mostlyComputing && " and mostly computing"}, so this isn&apos;t a no. </>
              )}
              Look through the universities, or ask a mentor to check for you.
            </p>
            <div className="sx-row mt-5">
              {browse.length === 0 && (
                <a href="#universities" className="sx-btn sx-btn-o sx-btn-s">Browse universities</a>
              )}
              {browse.map((c) => (
                <a key={c} href="#universities" className="sx-btn sx-btn-o sx-btn-s" onClick={() => onShowCountry(c)}>
                  Universities in {c}
                </a>
              ))}
              <Link href="/book" className="sx-btn sx-btn-s">Ask a mentor</Link>
            </div>
          </div>
        )}

        <Converted result={result} />

        <Group
          title="You meet the requirements"
          note="Your results meet everything we have on file for these."
          matches={result.eligible}
        />
        <Group
          title="Within reach"
          note="A few things to add, confirm or improve before you apply."
          matches={result.conditional}
        />
        <Group
          title="A longer route"
          note="Not a direct match yet. Each one shows a way to get there."
          matches={result.pathway}
        />

        <p className="mt-10 max-w-[60ch]">
          This is a guide, not a decision. Each university assesses applications case by case, and fees, dates and
          requirements change every year. Let a mentor confirm your shortlist before you apply.
        </p>
      </div>
    </section>
  );
}
