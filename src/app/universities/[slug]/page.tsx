import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { buildBoard, withNational } from "@/lib/admissions/board";
import { universityBySlug } from "@/lib/admissions/directory";
import { freshness, loadAdmissions } from "@/lib/admissions/store";
import { inSentence, longDate, statusOf, todayInEurope } from "@/lib/admissions/types";
import { BROAD_FIELD_LABEL, COUNTRY_BANDS } from "@/lib/eligibility/universities";
import { CONTACT } from "@/lib/site/content";
import Changes from "@/components/site/universities/Changes";
import ProgrammeList from "@/components/site/universities/ProgrammeList";
import StatusFlap from "@/components/site/universities/Status";
import { CallToAction, PageTop } from "@/components/site/parts";

// Pages are made the first time someone opens them, then refreshed hourly.
export const revalidate = 3600;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

const euro = (n: number) => `€${n.toLocaleString("en-US")}`;

const load = cache(async (slug: string) => {
  const u = universityBySlug(slug);
  if (!u) return null;
  const today = todayInEurope();
  const data = await loadAdmissions();
  const all = withNational(data.windows.filter((w) => w.university === slug), data.windows.filter((w) => w.university === null && w.country === u.country));
  const current = all.filter((w) => statusOf(w, today) !== "closed");
  const own = current.filter((w) => w.university !== null);
  const national = current.filter((w) => w.university === null);
  return {
    u, today, own, national, daily: freshness(data, today).daily,
    over: all.filter((w) => statusOf(w, today) === "closed").sort((a, b) => b.closes!.localeCompare(a.closes!))[0] ?? null,
    service: data.sources.find((s) => s.university === null && s.country === u.country)?.name ?? "one national service",
    facts: data.facts.find((f) => f.university === slug) ?? null,
    sources: data.sources.filter((s) => own.some((w) => w.source === s.id)),
    watched: data.sources.some((s) => s.university === slug && s.last_ok_at),
    changes: data.changes.filter((c) => c.university === slug).slice(0, 6),
    nearby: buildBoard(data, { status: "open", country: u.country, level: null, query: "" }, today).rows.filter((r) => r.slug && r.slug !== slug && !r.national).slice(0, 6),
  };
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await load(slug);
  if (!page) return { title: "University not found" };
  const { u, own, national, over } = page;
  const known = own.length + national.length > 0 || over !== null || u.curated;
  return {
    title: `${u.name}: Application Dates and Who Can Apply`,
    description: `Application dates, programmes, tuition and entry rules at ${u.name}, ${u.country}, for students from Bangladesh.`,
    alternates: { canonical: `https://nextupmentor.com/universities/${slug}` },
    // Thousands of pages with nothing confirmed on them would only be noise in search results.
    robots: known ? undefined : { index: false, follow: true },
  };
}

export default async function UniversityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await load(slug);
  if (!page) notFound();
  const { u, today, own, national, daily, over, service, facts, sources, watched, changes, nearby } = page;

  const hosts = new Intl.ListFormat("en-GB").format(sources.map((s) => s.address.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]));
  const fromPortal = sources.some((s) => s.kind === "portal");
  const live = own.filter((w) => !w.barred);
  const barred = own.length > 0 && live.length === 0;
  const board = [...own, ...national];
  const open = live.filter((w) => statusOf(w, today) === "open");
  const soon = live.filter((w) => statusOf(w, today) === "soon");
  const closes = open.map((w) => w.closes).filter((d): d is string => d !== null).sort()[0] ?? null;
  const opens = soon.map((w) => w.opens).filter((d): d is string => d !== null).sort()[0] ?? null;
  const lead = barred
    ? `${u.name} is recruiting for ${own[0].intake.toLowerCase()}, but its application site doesn't take applicants from Bangladesh for that intake.`
    : open.length
      ? `Taking applications ${open.some((w) => w.detail === null) ? "" : `for ${open.length} ${open.length === 1 ? "programme" : "programmes"} `}now.${closes ? ` The first deadline is ${longDate(closes)}.` : ""}`
      : soon.length
        ? `Applications open ${opens ? longDate(opens) : "soon"}${soon.some((w) => w.detail === null) ? "" : ` for ${soon.length} ${soon.length === 1 ? "programme" : "programmes"}`}.`
        : national.length
          ? `${national.map((w) => `${w.level}'s`).join(" and ")} applications in ${inSentence(u.country)} go through ${service}.`
          : over
          ? `Applications for ${over.intake.toLowerCase()} closed on ${longDate(over.closes!)}. ${over.condition ?? ""} We'll show the next dates here as soon as they're published.`
          : watched
            ? `Its application site has no open intake for you right now.${daily ? " We check it every day and will show the dates here as soon as they appear." : ""}`
            : "We haven't confirmed this university's application dates yet. Its own website has them, or ask us and we'll check for you.";

  const band = COUNTRY_BANDS[u.country];
  // One answer per question: when the portal lists tuition, that is the figure used.
  const listed = own.flatMap((w) => /^€([\d,.]+) per year$/.exec(w.tuition ?? "")?.[1]?.replace(/,/g, "") ?? []).map(Number);
  const range = listed.length === own.filter((w) => w.tuition).length && listed.length ? [Math.min(...listed), Math.max(...listed)] : null;
  const between = ([a, b]: number[]) => (a === b ? euro(a) : `${euro(a)} to ${euro(b)}`);
  const tuition: [string, string] | null = own.some((w) => w.tuition)
    ? ["Tuition a year", range ? between(range) : "Listed with each programme above"]
    : u.tuitionMin !== undefined && u.tuitionMax !== undefined
      ? ["Tuition a year", `${between([u.tuitionMin, u.tuitionMax])}${u.country === "Italy" && u.type === "Public" ? ", depending on family income" : ""}`]
      : band
        ? [`Tuition in ${inSentence(u.country)}`, `Usually ${between([band.tuitionMin, band.tuitionMax])} a year. This university's own may differ.`]
        : null;
  const english = facts?.english ?? (u.ielts !== undefined ? `IELTS ${u.ielts.toFixed(1)} is the usual minimum` : null);
  const ask = `${CONTACT.whatsapp}?text=${encodeURIComponent(`Hi, can you check ${u.name} (${u.country}) for me?`)}`;

  return (
    <>
      <PageTop title={u.name} lead={lead} width="20ch">
        <p className="mt-5 text-[19px]">{[u.city, u.country].filter(Boolean).join(", ")}</p>
        <div className="sx-row mt-8">
          <a href={ask} target="_blank" rel="noopener noreferrer" className="sx-btn">Ask a mentor about it</a>
          <a href={u.website} target="_blank" rel="noopener noreferrer" className="sx-btn sx-btn-o">Official website</a>
        </div>
      </PageTop>

      {own.length > 0 && !barred && (
        <section>
          <div className="sx-wrap sx-sec">
            <h2 className="sx-h2 mb-[clamp(28px,3.4vw,48px)]">Programmes and dates</h2>
            <ProgrammeList windows={own} today={today} />
            <p className="sx-small sx-muted mt-4 max-w-[62ch]">
              Read from {hosts} on {longDate(own[0].checked)}
              {fromPortal ? ", as an applicant from Bangladesh. These programmes are taught in English, and each links to its official page." : "."}
              {sources.some((s) => s.problem) && " Our latest check couldn't confirm these dates, so look at the official page before you rely on them."}
            </p>
          </div>
        </section>
      )}

      {national.length > 0 && (
        <section>
          <div className={`sx-wrap sx-sec ${own.length ? "!pt-0" : ""}`}>
            <h2 className="sx-h2 mb-[clamp(28px,3.4vw,48px)] max-w-[20ch]">Applying through {service}</h2>
            <div className="sx-rows">
              {national.map((w) => (
                <div key={w.id} className="sx-q !items-start">
                  <div>
                    <h3 className="sx-h3 sx-q-h">{w.programme}</h3>
                    <p className="mt-2">{w.intake}. {w.condition}</p>
                  </div>
                  <div>
                    <StatusFlap status={statusOf(w, today)} opens={w.opens} closes={w.closes} today={today} />
                    <p className="mt-2 text-[19px] font-bold">{w.opens && `${longDate(w.opens)} to `}{w.closes ? longDate(w.closes) : "no stated deadline"}</p>
                    <a href={w.url} target="_blank" rel="noopener noreferrer" className="sx-link">Official page</a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section>
        <div className={`sx-wrap ${board.length && !barred ? "pb-[clamp(60px,7.5vw,108px)]" : "sx-sec"}`}>
          <div className="sx-two">
            <div>
              <h2 className="sx-h2 mb-7">Who can apply</h2>
              {barred && (
                <>
                <p className="mb-5 border-2 border-ink p-5 text-[19px]">
                  <strong>Not open to applicants from Bangladesh for {own[0].intake.toLowerCase()}.</strong>
                  {own[0].condition && <> The university says: &ldquo;{own[0].condition}&rdquo;</>} This can change for the next intake.
                </p>
                <p className="sx-small sx-muted mb-5">
                  Read from {hosts} on {longDate(own[0].checked)}, as an applicant from Bangladesh.
                </p>
                </>
              )}
              {facts?.whoCanApply.length ? (
                <>
                  <ul className="sx-rows">
                    {facts.whoCanApply.map((x) => <li key={x} className="border-t-2 border-ink py-4 text-[19px]">{x}</li>)}
                  </ul>
                  <p className="sx-small sx-muted mt-4">
                    From the <a href={facts.source} target="_blank" rel="noopener noreferrer" className="sx-link">official admissions page</a>, read on {longDate(facts.checked)}.
                  </p>
                </>
              ) : (
                <p className="sx-body">
                  {barred ? "Ask us about similar universities that are open to you now, or see the ones below." : fromPortal ? "Each programme above links to its own requirements. Send us your results and we'll check them against the ones you like." : "We haven't written up this university's entry rules yet. Its own website has them, or send us your results and we'll check for you."}
                </p>
              )}
            </div>
            <div>
              <h2 className="sx-h2 mb-7">Good to know</h2>
              <dl className="border-b-2 border-ink">
                {[
                  tuition ?? ["Tuition", null],
                  ["English", english],
                  ["Application fee", facts?.fee],
                  ["Scholarships", facts?.scholarship ?? u.scholarship?.replace(" — ", ", ")],
                  ["Teaching language", u.language?.replace(/ & /g, " and ")],
                  ["Subjects", u.fields?.map((f) => BROAD_FIELD_LABEL[f]).join(", ")],
                  ["Type", u.type],
                  ["Also known for", u.note],
                ]
                  .filter((x): x is [string, string] => Boolean(x[1]))
                  .map(([label, value]) => (
                    <div key={label} className="sx-rule grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)]">
                      <dt>{label}</dt>
                      <dd className="font-bold">{value}</dd>
                    </div>
                  ))}
                <div className="sx-rule grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)]">
                  <dt>Website</dt>
                  <dd className="font-bold [overflow-wrap:anywhere]">
                    <a href={u.website} target="_blank" rel="noopener noreferrer" className="sx-link">{u.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {changes.length > 0 && (
        <section>
          <div className="sx-wrap pb-[clamp(60px,7.5vw,108px)]">
            <h2 className="sx-h2 mb-7">What changed here lately</h2>
            <Changes changes={changes} />
          </div>
        </section>
      )}

      {nearby.length > 0 && (
        <section className="sx-navy">
          <div className="sx-wrap sx-sec">
            <h2 className="sx-h2 mb-[clamp(28px,3.4vw,48px)] max-w-[18ch]">Also open now in {inSentence(u.country)}</h2>
            <ul className="grid gap-x-12 md:grid-cols-2">
              {nearby.map((r) => (
                <li key={r.slug} className="border-t-2 border-[var(--color-signal)] py-4">
                  <Link href={`/universities/${r.slug}`} className="text-[21px] font-extrabold hover:underline hover:underline-offset-4">{r.name}</Link>
                  <span className="sx-muted mt-1 block">
                    {r.programmes === null ? r.levels.map((l) => (l === "PhD" ? l : `${l}'s`)).join(", ") : `${r.programmes} ${r.programmes === 1 ? "programme" : "programmes"}`}{r.closes && `, first deadline ${longDate(r.closes)}`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <CallToAction title={`Want help applying to ${u.name.length > 38 ? "this university" : u.name}?`} />
    </>
  );
}
