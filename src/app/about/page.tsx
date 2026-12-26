import TeamPhoto from "@/components/sections/TeamPhoto";
import StudentsGuided from "@/components/site/StudentsGuided";
import { CallToAction, PageTop, StudentPhoto } from "@/components/site/parts";

const principles = [
  {
    title: "Lived experience over scripts",
    body: "Everyone who guides you has personally applied, won a visa and now studies in Europe. Advice comes from memory, not a manual.",
  },
  {
    title: "Radical transparency",
    body: "No hidden charges. You see every cost, make every payment yourself, and keep access to every account and email.",
  },
  {
    title: "You stay in control",
    body: "We guide the process and you own it. Your applications and logins are always yours, never locked behind an agency.",
  },
  {
    title: "We don't disappear at departure",
    body: "Housing, banking, residence permits, community. Our support continues long after the plane lands.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageTop
        title="We were the ones lost in this process."
        lead="So we built the guide we wished we'd had. NextUp Mentor is a student-led study-abroad consultancy in Bangladesh, focused on Europe."
      />

      <section>
        <div className="sx-wrap sx-sec">
          <div className="sx-two items-center [--sx-cols:minmax(0,.85fr)_minmax(0,1fr)]">
            <StudentPhoto />
            <div>
              <h2 className="sx-h2">Founded by students, not salespeople.</h2>
              <p className="sx-body mt-6">
                NextUp Mentor was founded by current and former students already living and studying across Europe. We went
                through the same visa processes, paperwork, money worries and cultural adjustments you&apos;re about to
                face.
              </p>
              <p className="sx-body mt-4">
                Because we lived it, we know what guidance a student truly needs, and what they don&apos;t.{" "}
                <StudentsGuided />
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="sx-navy">
        <div className="sx-wrap sx-sec">
          <h2 className="sx-h2 mb-[clamp(32px,4vw,56px)]">Four principles we won&apos;t bend</h2>
          <div className="sx-two !gap-y-0">
            {principles.map((p) => (
              <div key={p.title} className="border-t-2 border-[var(--color-signal)] pb-10 pt-[26px]">
                <h3 className="sx-h3 text-[var(--color-signal)]">{p.title}</h3>
                <p className="sx-body sx-muted mt-3 !max-w-[48ch]">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="sx-wrap sx-sec">
          <h2 className="sx-h2 mb-7">The people who guide you</h2>
          {/* Uploaded in Admin → Home photos → Team photo */}
          <TeamPhoto aspect="aspect-[4/3] md:aspect-[21/9]" />
        </div>
      </section>

      <CallToAction title="Talk to someone who's done it." />
    </>
  );
}
