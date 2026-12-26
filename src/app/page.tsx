import Link from "next/link";
import Timetable from "@/components/site/Timetable";
import LiveSection from "@/components/site/universities/LiveSection";
import StudentsGuided from "@/components/site/StudentsGuided";
import { CallToAction, RouteLine, StudentPhoto } from "@/components/site/parts";
import { QUESTIONS } from "@/lib/site/content";

// Application dates move, so the page is remade every ten minutes at most.
export const revalidate = 600;

const ROUTE = "var(--color-route)";
const SIGNAL = "var(--color-signal)";

const stops = [
  { name: "Discovery call", note: "Your goals, grades and budget", color: ROUTE, zone: "In Bangladesh" },
  { name: "University match", note: "Programmes that fit you", color: ROUTE },
  { name: "Offer letter", note: "Applications and documents", color: ROUTE },
  { name: "Visa", note: "Financial papers, embassy prep", color: ROUTE },
  { name: "Departure", note: "Ready before you fly", color: ROUTE },
  { name: "Housing", note: "Help finding a place", color: SIGNAL, zone: "In Europe" },
  { name: "Bank account", note: "Help opening one", color: SIGNAL },
  { name: "Residence permit", note: "Help with the paperwork", color: SIGNAL },
];

const keys = [
  {
    q: "Who pays the university and visa fees?",
    them: "The agency pays for you, with markups you can't see.",
    us: "You pay every fee directly. No middle-man markup.",
  },
  {
    q: "Who has your logins?",
    them: "The agency. You're locked out.",
    us: "You do. Every email and portal login stays yours.",
  },
  {
    q: "Who gives you advice?",
    them: "Sales staff working on commission.",
    us: "Students who made this exact journey themselves.",
  },
];

export default function Home() {
  return (
    <>
      <section className="sx-yellow">
        <div className="sx-wrap sx-top">
          <h1 className="sx-display">Next up: Europe.</h1>
          <div className="mb-[clamp(34px,3.2vw,46px)] mt-[clamp(22px,2.4vw,34px)] flex flex-wrap items-center justify-between gap-x-14 gap-y-6">
            <p className="sx-lead flex-[1_1_420px]">
              We&apos;re students from Bangladesh who already made this trip. We guide you from your first application to
              your first weeks there, and you keep control of every payment and login.
            </p>
            <div className="sx-row max-[900px]:w-full">
              <Link href="/book" className="sx-btn">Book a free consultation</Link>
              <Link href="/eligibility" className="sx-btn sx-btn-o">Check where you qualify</Link>
            </div>
          </div>
          <Timetable />
        </div>
      </section>

      <LiveSection />

      <section>
        <div className="sx-wrap sx-sec !pt-0">
          <h2 className="sx-h2 mb-[clamp(28px,3.4vw,48px)]">You ask. We answer straight.</h2>
          <div className="sx-rows">
            {QUESTIONS.map((q) => (
              <div key={q.en} className="sx-q">
                <h3 lang="bn" className="sx-h3 sx-bn">{q.bn}</h3>
                <p className="max-w-[48ch] text-[19px]">
                  <strong className="block">{q.en}</strong>
                  {q.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sx-navy">
        <div className="sx-wrap sx-sec">
          <h2 className="sx-h2 max-w-[18ch]">The line doesn&apos;t end at the airport.</h2>
          <p className="sx-body sx-muted mb-[clamp(48px,9vw,132px)] mt-[22px]">
            Housing, bank accounts, residence permits, finding your feet in a new city. We keep going after you land, and a
            student community is waiting there.
          </p>
          <RouteLine stops={stops} />
        </div>
      </section>

      <section>
        <div className="sx-wrap sx-sec">
          <h2 className="sx-h2 mb-[clamp(32px,4vw,56px)] max-w-[17ch]">Most agencies hold the keys. We hand them to you.</h2>
          <table className="sx-table text-[19px]">
            <thead className="!text-[17px]">
              <tr>
                <th scope="col" className="w-[27%]"><span className="sr-only">Question</span></th>
                <th scope="col" className="w-[34%]">A typical agency</th>
                <th scope="col" className="sx-us">NextUp</th>
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k.q}>
                  <th scope="row" className="sx-full text-[21px] font-extrabold leading-tight">{k.q}</th>
                  <td className="sx-full sx-muted" data-label="A typical agency">{k.them}</td>
                  <td className="sx-full sx-us" data-label="NextUp">{k.us}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <div className="sx-wrap pb-[clamp(60px,7.5vw,108px)]">
          <div className="sx-two items-center [--sx-cols:minmax(0,.85fr)_minmax(0,1fr)]">
            <StudentPhoto />
            <div>
              <h2 className="sx-h2">We were where you are now.</h2>
              <p className="sx-body mt-6">
                NextUp wasn&apos;t founded as an agency. It was founded by students already living and studying across
                Europe, who got through the visa stress, the documents, the money worries and the culture shock.
              </p>
              <p className="sx-body mb-7 mt-4"><StudentsGuided /></p>
              <Link href="/about" className="sx-btn sx-btn-o">Read our story</Link>
            </div>
          </div>
        </div>
      </section>

      <CallToAction title="Tell us your grades. We'll tell you honestly what's realistic." />
    </>
  );
}
