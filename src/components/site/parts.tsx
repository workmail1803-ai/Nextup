import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { CONTACT, STUDENT_PHOTO } from "@/lib/site/content";

/** Yellow page opening: one headline, one plain sentence, then the page's own tool. */
export function PageTop({ title, lead, children, width = "16ch" }: { title: ReactNode; lead?: ReactNode; children?: ReactNode; width?: string }) {
  return (
    <section className="sx-yellow">
      <div className="sx-wrap sx-top">
        <h1 className="sx-h1" style={{ maxWidth: width }}>{title}</h1>
        {lead && <p className="sx-lead mt-[clamp(18px,2vw,28px)]">{lead}</p>}
        {children}
      </div>
    </section>
  );
}

export function WhatsAppButton() {
  return (
    <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" className="sx-btn sx-btn-o">
      Message us on WhatsApp
    </a>
  );
}

/** Closing band. Every page ends on the same two ways to talk to someone. */
export function CallToAction({ title, action = "Book a free consultation" }: { title: string; action?: string }) {
  return (
    <section className="sx-yellow">
      <div className="sx-wrap sx-sec">
        <h2 className="sx-cta-h max-w-[20ch]">{title}</h2>
        <div className="sx-row mt-8">
          <Link href="/book" className="sx-btn">{action}</Link>
          <WhatsAppButton />
        </div>
      </div>
    </section>
  );
}

export interface Stop {
  name: string;
  note?: string;
  /** Heading above the line where a new stretch begins. */
  zone?: string;
  color?: string;
}

/** A route line. Horizontal on wide screens, vertical on phones. */
export function RouteLine({ stops, end = false, className = "" }: { stops: Stop[]; end?: boolean; className?: string }) {
  return (
    <ol className={`sx-line ${end ? "sx-line-end" : ""} ${className}`} style={{ "--stops": stops.length } as CSSProperties}>
      {stops.map((s) => (
        <li key={s.name} style={s.color ? ({ "--stop": s.color } as CSSProperties) : undefined}>
          {s.zone && (
            <span className="sx-zone" style={s.color === "var(--color-signal)" ? { color: s.color } : undefined}>{s.zone}</span>
          )}
          <b>{s.name}</b>
          {s.note && <small className="sx-muted">{s.note}</small>}
        </li>
      ))}
    </ol>
  );
}

export function StudentPhoto() {
  return (
    <div className="relative aspect-[4/5] w-full bg-[var(--color-placeholder)]">
      <Image src={STUDENT_PHOTO.src} alt={STUDENT_PHOTO.alt} fill sizes="(max-width: 900px) 100vw, 520px" className="object-cover object-[50%_22%]" />
    </div>
  );
}
