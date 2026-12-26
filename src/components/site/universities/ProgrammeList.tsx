"use client";

import { useMemo, useState } from "react";
import { daysBetween, LEVELS, longDate, statusOf, type AdmissionWindow, type Level, type Status } from "@/lib/admissions/types";
import StatusFlap from "./Status";

const FIRST = 15;
const ORDER: Record<Status, number> = { open: 0, soon: 1, barred: 2, closed: 3 };
const levelName = (l: Level) => (l === "PhD" ? "PhD" : `${l}'s`);

/** Every window we have for one university, soonest deadline first. */
export default function ProgrammeList({ windows, today }: { windows: AdmissionWindow[]; today: string }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<Level | null>(null);
  const [all, setAll] = useState(false);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return windows
      .map((w) => ({ w, status: statusOf(w, today) }))
      .filter(({ w, status }) => status !== "closed" && (!level || w.level === level) && (!q || w.programme.toLowerCase().includes(q)))
      .sort((a, b) => ORDER[a.status] - ORDER[b.status] || (a.w.closes ?? "9999").localeCompare(b.w.closes ?? "9999") || a.w.programme.localeCompare(b.w.programme));
  }, [windows, today, query, level]);

  const levels = LEVELS.filter((l) => windows.some((w) => w.level === l));
  const shown = all ? rows : rows.slice(0, FIRST);
  const tuition = windows.some((w) => w.tuition);

  return (
    <>
      {windows.length > 8 && (
        <div className="mb-7 flex flex-wrap items-end gap-x-6 gap-y-5">
          <label className="sx-field min-w-[260px] flex-1">
            Find a programme
            <input className="sx-input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Data science" />
          </label>
          {levels.length > 1 && (
            <div className="sx-seg" role="group" aria-label="Level">
              <button type="button" className="sx-chip" aria-pressed={level === null} onClick={() => setLevel(null)}>All levels</button>
              {levels.map((l) => (
                <button key={l} type="button" className="sx-chip" aria-pressed={level === l} onClick={() => setLevel(l)}>{levelName(l)}</button>
              ))}
            </div>
          )}
        </div>
      )}
      {rows.length ? (
        <table className="sx-table">
          <caption className="sr-only">Programmes and their application dates</caption>
          <thead>
            <tr>
              <th scope="col" className="w-[42%]">Programme</th>
              <th scope="col" className="w-[21%]">Applications</th>
              <th scope="col" className="w-[21%]">Dates</th>
              {tuition && <th scope="col">Tuition</th>}
            </tr>
          </thead>
          <tbody>
            {shown.map(({ w, status }) => (
              <tr key={w.id}>
                <th scope="row" className="sx-full font-normal">
                  <a href={w.url} target="_blank" rel="noopener noreferrer" className="text-[20px] font-extrabold leading-tight hover:underline hover:underline-offset-4">
                    {w.programme}
                  </a>
                  <span className="sx-small sx-muted mt-1 block">{w.detail ?? levelName(w.level)}</span>
                  {w.condition && <span className="sx-small mt-1 block">{w.condition}</span>}
                </th>
                <td className="sx-full">
                  <StatusFlap status={status} opens={w.opens} closes={w.closes} today={today} />
                </td>
                <td className={tuition ? undefined : "sx-full"}>
                  {status === "barred" ? w.intake : (
                    <>
                      {w.opens && w.opens > today && <span className="block">Opens {longDate(w.opens)}</span>}
                      <b className="block">{w.closes ? `Closes ${longDate(w.closes)}` : "No stated deadline"}</b>
                      <span className="sx-small">
                        {w.intake}{status === "open" && w.closes && `, ${daysBetween(today, w.closes)} days left`}
                      </span>
                    </>
                  )}
                </td>
                {tuition && <td data-label="Tuition">{w.tuition ?? "On its website"}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="sx-lead border-y-2 border-ink py-8">No programme matches. Clear the search or choose another level.</p>
      )}
      {rows.length > shown.length && (
        <button type="button" className="sx-btn sx-btn-o mt-6" onClick={() => setAll(true)}>Show all {rows.length}</button>
      )}
    </>
  );
}
