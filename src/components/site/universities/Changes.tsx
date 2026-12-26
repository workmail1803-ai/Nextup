import Link from "next/link";
import { universityBySlug } from "@/lib/admissions/directory";
import { longDate, type AdmissionChange } from "@/lib/admissions/types";

function sentence(c: AdmissionChange): string {
  const what = c.programme ?? `${c.programmes} programmes`;
  const day = (d: string | null) => (d ? longDate(d) : "no stated date");
  switch (c.kind) {
    case "closes":
      return `${what}: the deadline moved from ${day(c.before)} to ${day(c.after)}.`;
    case "opens":
      return `${what}: applications now open ${day(c.after)}, not ${day(c.before)}.`;
    case "removed":
      return `${what}: no longer listed for ${c.intake}.`;
    default:
      return `${what} added for ${c.intake}${c.after ? `, closing ${day(c.after)}` : ""}.`;
  }
}

/** What moved on the official sites lately. Hidden until something has. */
export default function Changes({ changes }: { changes: AdmissionChange[] }) {
  if (!changes.length) return null;
  return (
    <ul className="sx-rows">
      {changes.map((c, i) => {
        const u = c.university ? universityBySlug(c.university) : null;
        return (
          <li key={i} className="grid gap-x-8 gap-y-1 border-t-2 border-ink py-4 md:grid-cols-[130px_minmax(0,1fr)_minmax(0,1.5fr)]">
            <span className="sx-muted">{longDate(c.seen)}</span>
            <b>{u ? <Link href={`/universities/${c.university}`} className="sx-link">{u.name}</Link> : c.country}</b>
            <span>{sentence(c)}</span>
          </li>
        );
      })}
    </ul>
  );
}
