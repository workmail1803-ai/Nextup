import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CallToAction, PageTop, RouteLine } from "@/components/site/parts";
import {
  COUNTRY_GUIDES,
  COUNTRY_SLUGS,
  getCountryGuide,
} from "@/lib/seo/countries";

const SITE = "https://nextupmentor.com";

export function generateStaticParams() {
  return COUNTRY_SLUGS.map((country) => ({ country }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ country: string }>;
}): Promise<Metadata> {
  const { country } = await params;
  const guide = getCountryGuide(country);
  if (!guide) return { title: "Destination not found" };
  const url = `${SITE}/destinations/${guide.slug}`;
  return {
    title: guide.metaTitle,
    description: guide.metaDescription,
    keywords: guide.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: guide.metaTitle,
      description: guide.metaDescription,
      url,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: guide.metaTitle,
      description: guide.metaDescription,
    },
  };
}

export default async function CountryGuidePage({
  params,
}: {
  params: Promise<{ country: string }>;
}) {
  const { country } = await params;
  const guide = getCountryGuide(country);
  if (!guide) notFound();

  const url = `${SITE}/destinations/${guide.slug}`;

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE },
      { "@type": "ListItem", position: 2, name: "Destinations", item: `${SITE}/destinations` },
      { "@type": "ListItem", position: 3, name: `Study in ${guide.name}`, item: url },
    ],
  };

  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: `${guide.name} study abroad agency`,
    provider: { "@type": "EducationalOrganization", name: "NextUp Mentor", url: SITE },
    areaServed: { "@type": "Country", name: "Bangladesh" },
    description: guide.metaDescription,
    name: `Study in ${guide.name} — university admission & visa support`,
  };

  const others = COUNTRY_GUIDES.filter((c) => c.slug !== guide.slug);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }} />

      <PageTop title={guide.heading} lead={guide.intro} width="18ch">
        <div className="sx-row mt-8">
          <Link href="/book" className="sx-btn">Book a free consultation</Link>
          <Link href="/eligibility" className="sx-btn sx-btn-o">Check where you qualify</Link>
        </div>
        <dl className="sx-facts sx-rule mt-12 pt-6">
          {guide.stats.map((s) => (
            <div key={s.label}>
              <dt>{s.label}</dt>
              <dd>{s.value}</dd>
            </div>
          ))}
        </dl>
      </PageTop>

      <section>
        <div className="sx-wrap sx-sec">
          <h2 className="sx-h2 mb-[clamp(28px,3.4vw,48px)] max-w-[20ch]">Why students from Bangladesh choose {guide.name}</h2>
          <div className="sx-rows">
            {guide.why.map((w) => (
              <div key={w.title} className="sx-q">
                <h3 className="sx-h3 sx-q-h">{w.title}</h3>
                <p className="text-[19px]">{w.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sx-navy">
        <div className="sx-wrap sx-sec">
          <h2 className="sx-h2 mb-[clamp(40px,5vw,72px)] max-w-[18ch]">Your route to {guide.name}</h2>
          <RouteLine stops={guide.process.map((p) => ({ name: p.step, note: p.desc, color: "var(--color-route)" }))} />
        </div>
      </section>

      <section>
        <div className="sx-wrap sx-sec">
          <h2 className="sx-h2 max-w-[18ch]">Universities our students apply to</h2>
          <p className="sx-body mt-5">We match you to the ones where your profile is genuinely competitive.</p>
          <ul className="mt-8 grid gap-x-12 border-b-2 border-ink md:grid-cols-2">
            {guide.universities.map((u) => (
              <li key={u} className="sx-rule py-4 text-[20px] font-bold">{u}</li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <div className="sx-wrap pb-[clamp(60px,7.5vw,108px)]">
          <h2 className="sx-h2 mb-[clamp(28px,3.4vw,48px)]">Questions about {guide.name}</h2>
          <div className="sx-rows">
            {guide.faqs.map((f) => (
              <div key={f.q} className="sx-q !items-start">
                <h3 className="sx-h3 sx-q-h">{f.q}</h3>
                <p className="text-[19px]">{f.a}</p>
              </div>
            ))}
          </div>
          <p className="mt-10 flex flex-wrap items-baseline gap-x-6 gap-y-2 text-[19px]">
            <span>Compare with</span>
            {others.map((o) => (
              <Link key={o.slug} href={`/destinations/${o.slug}`} className="sx-link">{o.name}</Link>
            ))}
          </p>
        </div>
      </section>

      <CallToAction title={`Ready to start your ${guide.name} application?`} />
    </>
  );
}
