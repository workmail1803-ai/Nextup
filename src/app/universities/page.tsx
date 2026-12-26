import type { Metadata } from "next";
import Link from "next/link";
import { buildBoard, type BoardRow, type BoardStatus } from "@/lib/admissions/board";
import { freshness, loadAdmissions } from "@/lib/admissions/store";
import { LEVELS, longDate, todayInEurope, type Level } from "@/lib/admissions/types";
import { DIRECTORY_COUNTRIES, DIRECTORY_TOTAL } from "@/lib/eligibility/universities";
import BoardFilters from "@/components/site/universities/BoardFilters";
import Changes from "@/components/site/universities/Changes";
import StatusFlap from "@/components/site/universities/Status";
import { CallToAction, PageTop } from "@/components/site/parts";

export const metadata: Metadata = {
  title: "University Application Dates and Deadlines",
  description:
    "See which universities are taking applications now, for which programmes and intakes, and who can apply. Read from official university websites, for students from Bangladesh.",
  alternates: { canonical: "https://nextupmentor.com/universities" },
};

const STEP = 25;
const TABS: { key: BoardStatus | "all"; label: string }[] = [
  { key: "open", label: "Open now" },
  { key: "soon", label: "Opening soon" },
  { key: "barred", label: "Not open to Bangladesh" },
  { key: "all", label: "Every university" },
];
const COUNTRIES = [...DIRECTORY_COUNTRIES].sort((a, b) => a.localeCompare(b));
const num = (n: number) => n.toLocaleString("en-US");

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

function Row({ r, today }: { r: BoardRow; today: string }) {
  const levels = r.levels.map((l) => (l === "PhD" ? "PhD" : `${l}'s`)).join(", ");
  return (
    <tr className="relative">
      <th scope="row" className="sx-full font-normal">
        <Link
          href={r.slug ? `/universities/${r.slug}` : `/universities?country=${encodeURIComponent(r.country)}`}
          prefetch={false}
          className="text-[22px] font-extrabold leading-tight after:absolute after:inset-0 hover:underline hover:underline-offset-4"
        >
          {r.name}
        </Link>
        {r.slug && <span className="mt-1 block">{r.country}</span>}
      </th>
      <td className="sx-full">
        <StatusFlap status={r.status} opens={r.opens} closes={r.closes} today={today} watched={r.watched} />
      </td>
      {r.status === "none" ? (
        <td className="max-[900px]:!hidden" colSpan={2} />
      ) : (
        <>
          <td>
            <b className="block">{r.programmes === null ? levels : `${num(r.programmes)} ${r.programmes === 1 ? "programme" : "programmes"}`}</b>
            {r.programmes === null ? r.intake : `${levels}, ${r.intake?.toLowerCase()}`}
          </td>
          <td>
            {r.opens && r.opens > today && <span className="block">Opens {longDate(r.opens)}</span>}
            {r.status !== "barred" && r.status !== "closed" && <b className="block">{r.closes ? `Closes ${longDate(r.closes)}` : "No stated deadline"}</b>}
            {r.varies && <span className="sx-small">first deadline, others later</span>}
          </td>
        </>
      )}
    </tr>
  );
}

export default async function UniversitiesPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const today = todayInEurope();
  const data = await loadAdmissions();
  const status = TABS.find((t) => t.key === one(params.status))?.key ?? "open";
  const level = LEVELS.find((l) => l === one(params.level)) ?? (null as Level | null);
  const country = one(params.country) || null;
  const query = one(params.q).slice(0, 80);
  const show = Math.min(Math.max(Number(one(params.show)) || STEP, STEP), 2000);
  const { rows, counts } = buildBoard(data, { status, level, country, query }, today);
  const read = new Set([...data.sources, ...data.windows].map((x) => x.university).filter(Boolean)).size;

  const link = (patch: Record<string, string>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries({ q: query, country: country ?? "", level: level ?? "", status, ...patch })) if (v) next.set(k, v);
    return `/universities?${next}`;
  };

  return (
    <>
      <PageTop
        width="14ch"
        title="Who's taking applications today."
        lead={`Application dates from official university sources, ${freshness(data, today).words}, for students from Bangladesh. Tap a university to see its programmes, deadlines and who can apply.`}
      >
        <div className="mt-[clamp(32px,3.4vw,48px)]">
          <BoardFilters countries={COUNTRIES} />
          <nav className="sx-seg mt-6" aria-label="Show">
            {TABS.map((t) => (
              <Link key={t.key} href={link({ status: t.key })} scroll={false} className="sx-chip" aria-current={status === t.key ? "page" : undefined}>
                {t.label}
                <span className="ml-2 font-normal">{num(counts[t.key])}</span>
              </Link>
            ))}
          </nav>
        </div>

        {rows.length > 0 ? (
          <table className="sx-table mt-8">
            <caption className="sr-only">Universities and their application dates</caption>
            <thead>
              <tr>
                <th scope="col" className="w-[35%]">University</th>
                <th scope="col" className="w-[21%]">Applications</th>
                <th scope="col" className="w-[22%]">Programmes</th>
                <th scope="col">Dates</th>
              </tr>
            </thead>
            <tbody>{rows.slice(0, show).map((r) => <Row key={r.slug ?? r.name} r={r} today={today} />)}</tbody>
          </table>
        ) : (
          <p className="sx-lead mt-8 border-y-2 border-ink py-8">
            Nothing matches here.{" "}
            {status !== "all" && counts.all > 0 && (
              <Link href={link({ status: "all" })} className="sx-link">See all {num(counts.all)} matching universities</Link>
            )}
          </p>
        )}
        {rows.length > show && (
          <Link href={link({ show: String(show + STEP * 2) })} scroll={false} className="sx-btn sx-btn-o mt-6">
            Show more universities
          </Link>
        )}
        <p className="sx-small mt-5 max-w-[62ch]">
          Where a university sets dates by nationality, these are the ones for Bangladesh. It can change them at any time,
          so check its own page before you pay any fee. Every university here links to it.
        </p>
      </PageTop>

      {data.changes.length > 0 && (
        <section>
          <div className="sx-wrap sx-sec">
            <h2 className="sx-h2 mb-[clamp(28px,3.4vw,48px)]">What changed lately</h2>
            <Changes changes={data.changes.slice(0, 12)} />
          </div>
        </section>
      )}

      <section className="sx-navy">
        <div className="sx-wrap sx-sec">
          <h2 className="sx-h2 mb-[clamp(32px,4vw,56px)] max-w-[20ch]">Where these dates come from</h2>
          <div className="sx-three">
            {[
              ["The university itself", `We read universities' own application portals and pages, and official services such as UCAS and Common App. Together they give us dates for ${num(read)} universities, plus every one covered by a national service.`],
              ["As a student from Bangladesh", "Many universities show different deadlines by nationality. We read the one that applies to you, and say so when an intake isn't open to Bangladesh."],
              ["Never a guess", `${num(DIRECTORY_TOTAL)} universities are listed. Where we haven't confirmed a date, we tell you that and link to the official site.`],
            ].map(([title, body]) => (
              <div key={title} className="border-t-2 border-[var(--color-signal)] pt-6">
                <h3 className="sx-h3 text-[var(--color-signal)]">{title}</h3>
                <p className="sx-muted mt-3 text-[19px]">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CallToAction title="Found one that's open? Let's check you qualify." />
    </>
  );
}
