"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useCurrency } from "@/context/CurrencyContext";
import { db, Package } from "@/lib/supabase";
import { toFare } from "@/lib/site/packages";
import { CurrencyChoice, Money } from "@/components/site/Money";
import PaymentModal from "@/components/PaymentModal";

export default function PackageDetailsPage() {
  const params = useParams();
  const id = params.id as string;
  const [pkg, setPkg] = useState<Package | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const { formatPrice } = useCurrency();

  useEffect(() => {
    if (!id) return;
    db.packages
      .getById(id)
      .then(setPkg)
      .catch((e) => console.error("Error fetching package:", e))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <section className="sx-yellow min-h-[70vh]">
        <div className="sx-wrap sx-top" role="status">
          <p className="sx-lead">Loading this package…</p>
        </div>
      </section>
    );
  }

  if (!pkg) {
    return (
      <section className="sx-yellow min-h-[70vh]">
        <div className="sx-wrap sx-top">
          <h1 className="sx-h1">We can&apos;t find that package.</h1>
          <p className="sx-lead mt-6">It may have been renamed or taken down.</p>
          <Link href="/services" className="sx-btn mt-8">See all packages</Link>
        </div>
      </section>
    );
  }

  const fare = toFare(pkg);
  const images = pkg.images ?? [];

  return (
    <>
      <section className="sx-yellow">
        <div className="sx-wrap sx-top">
          <nav className="mb-6 flex flex-wrap gap-2.5 font-semibold" aria-label="Breadcrumb">
            <Link href="/services" className="sx-link">All packages</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{pkg.title}</span>
          </nav>
          <div className="sx-two [--sx-cols:minmax(0,1.2fr)_minmax(0,1fr)]">
            <div>
              {/* Package names are single long words, so this sits below the usual h1 size. */}
              <h1 className="sx-h1 text-[clamp(28px,9.2vw,44px)] [overflow-wrap:anywhere] lg:text-[clamp(44px,4.1vw,60px)]">
                {pkg.title}
              </h1>
              {pkg.subtitle && <p className="sx-lead mt-6">{pkg.subtitle}</p>}
            </div>
            <div className="sx-panel">
              <p className="sx-h2 whitespace-nowrap text-[clamp(32px,3.4vw,48px)]"><Money bdt={fare.price} /></p>
              {fare.milestones.length > 0 && (
                <dl className="mt-5 border-b-2 border-ink">
                  {fare.milestones.map((m) => (
                    <div key={m.label} className="sx-rule flex justify-between gap-4 py-3">
                      <dt className="first-letter:uppercase">{m.label}</dt>
                      <dd className="whitespace-nowrap font-bold"><Money bdt={m.amount} /></dd>
                    </div>
                  ))}
                </dl>
              )}
              <button type="button" onClick={() => setModalOpen(true)} className="sx-btn mt-6 w-full">
                Book {pkg.title}
              </button>
              <p className="sx-small mt-4">
                You pay the university and visa fees directly. No hidden charges. Ask us about installments and available
                discounts.
              </p>
              <div className="mt-5"><CurrencyChoice /></div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="sx-wrap sx-sec">
          <h2 className="sx-h2 mb-8">What&apos;s included</h2>
          <ul className="grid gap-x-12 border-b-2 border-ink md:grid-cols-2">
            {fare.includes.map((f) => (
              <li key={f} className="sx-rule py-4 text-[19px] font-medium">{f}</li>
            ))}
          </ul>

          {images.length > 0 && (
            <div className="mt-14">
              <div className="relative aspect-[4/3] max-w-[760px] bg-[var(--color-placeholder)]">
                <Image src={images[activeImage]} alt={pkg.title} fill sizes="(max-width: 900px) 100vw, 760px" className="object-cover" />
              </div>
              {images.length > 1 && (
                <div className="mt-3 flex gap-3 overflow-x-auto p-1">
                  {images.map((img, idx) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => setActiveImage(idx)}
                      aria-label={`Show image ${idx + 1}`}
                      aria-pressed={activeImage === idx}
                      className={`relative h-20 w-20 flex-none border-2 ${activeImage === idx ? "border-ink" : "border-line"}`}
                    >
                      <Image src={img} alt="" fill sizes="80px" className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <PaymentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        packageId={pkg.id}
        packageTitle={pkg.title}
        packagePrice={formatPrice(pkg.price)}
        packageAmount={pkg.price}
      />
    </>
  );
}
