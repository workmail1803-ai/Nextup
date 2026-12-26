"use client";

import { useState, type FormEvent, type InputHTMLAttributes } from "react";
import { INSTITUTIONS } from "@/lib/eligibility/catalog";
import { FIELDS, type ApplicantProfile, type EnglishTest, type StudyLevel } from "@/lib/eligibility/types";
import { DESTINATIONS } from "@/lib/site/content";

/** Each test's own scale, so a score can't be typed on the wrong one. */
const TESTS: Record<Exclude<EnglishTest, "None">, { label: string; min: number; max: number; step: number; eg: string }> = {
  IELTS: { label: "IELTS overall score", min: 0, max: 9, step: 0.5, eg: "6.5" },
  TOEFL: { label: "TOEFL score, out of 120", min: 0, max: 120, step: 1, eg: "85" },
  PTE: { label: "PTE Academic score", min: 10, max: 90, step: 1, eg: "60" },
  Duolingo: { label: "Duolingo score", min: 10, max: 160, step: 5, eg: "120" },
};

/** Two fields that belong together stay side by side, on phones too. */
const PAIR = "sx-full grid grid-cols-2 items-end gap-x-4 sm:gap-x-6";

function NumberField({ label, ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="sx-field">
      {label}
      <input
        className="sx-input"
        type="number"
        inputMode="decimal"
        // Scrolling the page over a focused number box would otherwise change it.
        onWheel={(e) => e.currentTarget.blur()}
        {...input}
      />
    </label>
  );
}

/**
 * Asks only for results the matcher uses at the chosen level: the HSC GPA for a
 * Bachelor's, the CGPA and university for a Master's. The ones that decide the
 * answer are required: the matcher reads a blank as "within reach", which would
 * be a promise made to someone who has told us nothing.
 */
export default function ProfileForm({ onSubmit }: { onSubmit: (profile: ApplicantProfile) => void }) {
  const [level, setLevel] = useState<StudyLevel>("Master");
  const [test, setTest] = useState<EnglishTest>("IELTS");
  const [scale, setScale] = useState(4);
  const master = level === "Master";

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim() || undefined;
    const number = (name: string) => {
      const value = text(name);
      return value === undefined ? undefined : Number(value);
    };
    onSubmit({
      studyLevel: level,
      hscGpa: number("hsc"),
      bachelorField: master ? text("field") : undefined,
      intendedField: master ? undefined : text("field"),
      institutionKey: text("institution"),
      cgpa: number("cgpa"),
      cgpaScale: scale,
      englishTest: test,
      englishOverall: number("english"),
      englishMinBand: number("band"),
      yearsExperience: number("experience"),
      greQuant: number("greQuant"),
      greVerbal: number("greVerbal"),
      greAW: number("greWriting"),
      gmat: number("gmat"),
      preferredCountries: data.getAll("country").map(String),
    });
  }

  return (
    <form onSubmit={submit} className="sx-form">
      <fieldset className="sx-field sx-full">
        <legend>I want to study a</legend>
        <div className="sx-seg">
          {(["Bachelor", "Master"] as const).map((l) => (
            <label key={l} className="sx-chip">
              <input type="radio" name="level" className="sr-only" checked={level === l} onChange={() => setLevel(l)} />
              {l}&apos;s
            </label>
          ))}
        </div>
      </fieldset>

      <label className="sx-field sx-full">
        {master ? "Field of your Bachelor's degree" : "Field you want to study"}
        <select className="sx-input" name="field" defaultValue="" required>
          <option value="">Select a field</option>
          {FIELDS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
        </select>
      </label>

      {master ? (
        <>
          <label className="sx-field sx-full">
            <span>
              Where you studied <span className="sx-hint">(Germany and Australia check this)</span>
            </span>
            <select className="sx-input" name="institution" defaultValue="">
              <option value="">Select your university</option>
              {INSTITUTIONS.map((i) => <option key={i.key} value={i.key}>{i.label}</option>)}
            </select>
          </label>
          <div className={PAIR}>
            <NumberField label="Bachelor's CGPA" name="cgpa" required min={0} max={scale} step={0.01} placeholder="3.42" />
            <label className="sx-field">
              Out of
              <select className="sx-input" value={scale} onChange={(e) => setScale(Number(e.target.value))}>
                <option value={4}>4.0</option>
                <option value={5}>5.0</option>
              </select>
            </label>
          </div>
        </>
      ) : (
        <div className="sx-full">
          <NumberField label="HSC GPA, out of 5.0" name="hsc" required min={0} max={5} step={0.01} placeholder="4.85" />
        </div>
      )}

      <div className={PAIR}>
        <label className="sx-field">
          English test
          <select className="sx-input" value={test} onChange={(e) => setTest(e.target.value as EnglishTest)}>
            {Object.keys(TESTS).map((t) => <option key={t}>{t}</option>)}
            <option value="None">Not taken yet</option>
          </select>
        </label>
        {test !== "None" && (
          <NumberField
            key={test}
            label={TESTS[test].label}
            name="english"
            required
            min={TESTS[test].min}
            max={TESTS[test].max}
            step={TESTS[test].step}
            placeholder={TESTS[test].eg}
          />
        )}
      </div>

      <fieldset className="sx-field sx-full">
        <legend>Preferred destinations, optional</legend>
        <div className="sx-seg">
          {DESTINATIONS.map((d) => (
            <label key={d.name} className="sx-chip">
              <input type="checkbox" name="country" value={d.name} className="sr-only" />
              {d.name}
            </label>
          ))}
        </div>
      </fieldset>

      {(master || test === "IELTS") && (
        <details className="sx-more sx-full -my-2">
          <summary>More scores, optional</summary>
          <div className="sx-form pb-3 pt-3">
            {test === "IELTS" && (
              <NumberField label="Lowest IELTS band" name="band" min={0} max={9} step={0.5} placeholder="6.0" />
            )}
            {master && (
              <>
                <NumberField label="Years of work experience" name="experience" min={0} max={40} step={1} placeholder="0" />
                <NumberField label="GRE Quant" name="greQuant" min={130} max={170} step={1} placeholder="161" />
                <NumberField label="GRE Verbal" name="greVerbal" min={130} max={170} step={1} placeholder="152" />
                <NumberField label="GRE Writing" name="greWriting" min={0} max={6} step={0.5} placeholder="3.5" />
                <NumberField label="GMAT" name="gmat" min={200} max={805} step={5} placeholder="650" />
              </>
            )}
          </div>
        </details>
      )}

      <div className="sx-full">
        <button type="submit" className="sx-btn max-[900px]:w-full">See my matches</button>
        <p className="sx-small mt-4">Your answers stay in your browser. Nothing is sent to us.</p>
      </div>
    </form>
  );
}
