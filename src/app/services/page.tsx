import Link from "next/link";
import { db } from "@/lib/supabase";
import { FARE_STOPS, toFare, type Fare } from "@/lib/site/packages";
import { CurrencyChoice, Money } from "@/components/site/Money";
import { CallToAction, PageTop, RouteLine, WhatsAppButton } from "@/components/site/parts";

// Prices come from the admin panel. Edits there show here within a minute.
export const revalidate = 60;

const SHOWN = 7;

async function loadFares(): Promise<Fare[]> {
  try {
    return (await db.packages.getAll()).map(toFare);
  } catch (e) {
    console.error("Could not load packages:", e);
    return [];
  }
}

function FareRow({ fare }: { fare: Fare }) {
  return (
    <div className="sx-fare">
      <div>
        <h2 className="sx-h3">{fare.title}</h2>
        <p className="mt-1.5 text-[20px] font-bold"><Money bdt={fare.price} /></p>
      </div>
      <div>
        <div className="sx-track">
          <div className="sx-bar" style={{ left: `${fare.from * 20}%`, width: `calc(${(fare.to - fare.from) * 20}% + 30px)` }}>
            {fare.popular && "Most popular"}
          </div>
        </div>
        <div className="sx-due">
          {FARE_STOPS.map((stop, i) => {
            const m = fare.milestones.find((x) => x.stop === i);
            return (
              <span key={stop}>
                {m && (
                  <>
                    <b><Money bdt={m.amount} /></b>
                    {m.label}
                  </>
                )}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function FareCard({ fare }: { fare: Fare }) {
  return (
    <div className="sx-rule py-[22px]">
      <h2 className="sx-h3 text-[clamp(26px,8.2vw,32px)]">{fare.title}</h2>
      <p className="mt-1.5 text-[20px] font-bold">
        <Money bdt={fare.price} />
        {fare.popular && ". Most popular."}
      </p>
      <p className="mb-3 mt-2">{fare.subtitle}</p>
      {fare.milestones.map((m) => (
        <p key={m.label} className="flex justify-between gap-4 py-2">
          <span className="first-letter:uppercase">{m.label}</span>
          <b className="whitespace-nowrap"><Money bdt={m.amount} /></b>
        </p>
      ))}
    </div>
  );
}

export default async function ServicesPage() {
  const fares = await loadFares();

  return (
    <>
      <PageTop
        title="Choose how far we travel with you."
        lead="Every package covers a stretch of the same journey. You pay us in stages as your file moves, and you pay the university and visa fees directly."
      >
        {fares.length > 0 ? (
          <>
            <div className="sx-wide mt-[62px]">
              <div className="sx-fare-head">
                <span />
                <RouteLine stops={FARE_STOPS.map((name) => ({ name }))} end className="pb-[26px]" />
              </div>
              {fares.map((f) => <FareRow key={f.id} fare={f} />)}
              <div className="sx-rule" />
            </div>
            <div className="sx-narrow mt-[34px] border-b-2 border-ink">
              {fares.map((f) => <FareCard key={f.id} fare={f} />)}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p className="sx-small">No hidden charges. Ask us about installments and available discounts.</p>
              <CurrencyChoice />
            </div>
          </>
        ) : (
          <div className="mt-10">
            <p className="sx-lead mb-6">We&apos;re updating our packages. Message us and we&apos;ll send you the current prices.</p>
            <WhatsAppButton />
          </div>
        )}
      </PageTop>

      {fares.length > 0 && (
        <section>
          <div className="sx-wrap sx-sec">
            <h2 className="sx-h2 mb-[clamp(32px,4vw,56px)]">What each one includes</h2>
            <div className="sx-three">
              {fares.map((f) => (
                <div key={f.id} className="flex flex-col">
                  <h3 className="sx-h3">{f.title}</h3>
                  <p className="mt-3">{f.subtitle}</p>
                  <ul className="sx-inc">
                    {f.includes.slice(0, SHOWN).map((x) => <li key={x}>{x}</li>)}
                  </ul>
                  <Link href={`/packages/${f.id}`} className="sx-btn sx-btn-o self-start">See everything in {f.title}</Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <CallToAction title="Not sure how far you need us?" action="Book a free call" />
    </>
  );
}
