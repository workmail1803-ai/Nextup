import Link from "next/link";
import { db, type Destination } from "@/lib/supabase";
import { DESTINATIONS, type SiteDestination } from "@/lib/site/content";
import RouteMap from "@/components/site/RouteMap";
import { CallToAction, PageTop } from "@/components/site/parts";

// Highlights come from the admin panel. Edits there show here within a minute.
export const revalidate = 60;

async function loadAdminDestinations(): Promise<Destination[]> {
  try {
    return await db.destinations.getAll();
  } catch (e) {
    console.error("Could not load destinations:", e);
    return [];
  }
}

const key = (name: string) => name.trim().toLowerCase();
/** Highlights are typed by hand and often end in a stray semicolon. */
const tidy = (items: string[] | null | undefined) =>
  (items ?? []).map((h) => h.replace(/\s*;\s*$/, "").trim()).filter(Boolean);

function Highlights({ country, items }: { country: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <details className="sx-more mt-3">
      <summary>More about studying in {country}</summary>
      <ul className="mt-2 grid list-disc gap-x-10 gap-y-1.5 pl-5 sm:grid-cols-2">
        {items.map((h) => <li key={h}>{h}</li>)}
      </ul>
    </details>
  );
}

function Country({ d, highlights }: { d: SiteDestination; highlights: string[] }) {
  return (
    <article id={key(d.name)} className="sx-country">
      <div>
        <h2 className="sx-h2">{d.name}</h2>
        {d.guide ? (
          <Link href={`/destinations/${d.guide}`} className="sx-btn sx-btn-o mt-5">Read the {d.name} guide</Link>
        ) : (
          <Link href="/contact" className="sx-btn sx-btn-o mt-5">Ask about {d.name}</Link>
        )}
      </div>
      <div>
        <dl className="sx-facts">
          <div>
            <dt>Tuition a year</dt>
            <dd>{d.zeroTuition ? <span className="sx-free">{d.tuition}</span> : d.tuition}</dd>
          </div>
          <div><dt>Living a month</dt><dd>{d.living}</dd></div>
          <div><dt>Intake</dt><dd>{d.intake}</dd></div>
          <div><dt>Work</dt><dd>{d.work}</dd></div>
        </dl>
        <p className="mt-5 max-w-[64ch] text-[19px]">{d.about}</p>
        {d.universities && <p className="sx-muted mt-2.5">Universities include {d.universities}.</p>}
        <Highlights country={d.name} items={highlights} />
      </div>
    </article>
  );
}

export default async function DestinationsPage() {
  const admin = await loadAdminDestinations();
  const byName = new Map(admin.map((a) => [key(a.country), a]));
  // Countries added in the admin panel that don't have their costs written up yet.
  const extra = admin.filter((a) => !DESTINATIONS.some((d) => key(d.name) === key(a.country)));

  return (
    <>
      <PageTop
        width="15ch"
        title="Six countries, one Schengen area."
        lead="Each has its own costs, intakes and work rights. Compare them here, then talk to someone who has made the move."
      />

      <section className="sx-navy">
        <div className="sx-wrap py-[clamp(36px,4vw,56px)]">
          <RouteMap />
          <p className="sx-narrow text-[23px] font-bold leading-tight">
            One residence permit lets you travel between all six, and across the rest of the Schengen area.
          </p>
        </div>
      </section>

      <section>
        <div className="sx-wrap sx-sec">
          <div className="sx-rows">
            {DESTINATIONS.map((d) => (
              <Country key={d.name} d={d} highlights={tidy(byName.get(key(d.name))?.highlights)} />
            ))}
            {extra.map((a) => (
              <article key={a.id} id={key(a.country)} className="sx-country">
                <div>
                  <h2 className="sx-h2">{a.country}</h2>
                  <Link href="/contact" className="sx-btn sx-btn-o mt-5">Ask about {a.country}</Link>
                </div>
                <div>
                  <p className="max-w-[64ch] text-[19px]">{a.description}</p>
                  <Highlights country={a.country} items={tidy(a.highlights)} />
                </div>
              </article>
            ))}
          </div>
          <p className="sx-small sx-muted mt-[18px] max-w-[75ch]">
            Typical ranges. We confirm the exact cost and requirements for your programme before you apply.
          </p>
        </div>
      </section>

      <CallToAction title="Can't decide? Talk it through with us." />
    </>
  );
}
