import Link from "next/link";
import { buildBoard } from "@/lib/admissions/board";
import { freshness, loadAdmissions } from "@/lib/admissions/store";
import { longDate, todayInEurope } from "@/lib/admissions/types";
import { DIRECTORY_TOTAL } from "@/lib/eligibility/universities";
import StatusFlap from "./Status";

/** The home page's window onto the live board: what closes next. */
export default async function LiveSection() {
  const today = todayInEurope();
  const data = await loadAdmissions();
  const { rows, counts } = buildBoard(data, { status: "open", country: null, level: null, query: "" }, today);
  const next = rows.filter((r) => r.closes).slice(0, 6);
  if (!next.length) return null;
  return (
    <section>
      <div className="sx-wrap sx-sec">
        <h2 className="sx-h2 max-w-[18ch]">Applications closing next</h2>
        <p className="sx-body mb-[clamp(28px,3.4vw,48px)] mt-5">
          {counts.open.toLocaleString("en-US")} universities are open to students from Bangladesh today. Dates come from
          official sites, {freshness(data, today).words}.
        </p>
        <ul className="sx-rows">
          {next.map((r) => (
            <li key={r.slug ?? r.name} className="relative grid items-center gap-x-8 gap-y-2 border-t-2 border-ink py-5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
              <span>
                <Link
                  href={r.slug ? `/universities/${r.slug}` : `/universities?country=${encodeURIComponent(r.country)}`}
                  className="text-[23px] font-extrabold leading-tight after:absolute after:inset-0 hover:underline hover:underline-offset-4"
                >
                  {r.name}
                </Link>
                {r.slug && <span className="block">{r.country}</span>}
              </span>
              <span>
                <b className="block">{r.closes && longDate(r.closes)}</b>
                {r.levels.map((l) => (l === "PhD" ? "PhD" : `${l}'s`)).join(", ")}, {r.intake?.toLowerCase()}
              </span>
              <span className="md:text-right"><StatusFlap status={r.status} opens={r.opens} closes={r.closes} today={today} /></span>
            </li>
          ))}
        </ul>
        <div className="sx-row mt-8">
          <Link href="/universities" className="sx-btn">See what&apos;s open now</Link>
          <Link href="/universities?status=all" className="sx-btn sx-btn-o">Look up any of {DIRECTORY_TOTAL.toLocaleString("en-US")} universities</Link>
        </div>
      </div>
    </section>
  );
}
