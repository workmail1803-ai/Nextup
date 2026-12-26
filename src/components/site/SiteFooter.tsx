"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CONTACT, NAV } from "@/lib/site/content";

const LOW = [
  { name: "FAQ in English", href: "/docs/nextup-faq-english.pdf" },
  { name: "FAQ in Banglish", href: "/docs/nextup-faq-banglish.pdf" },
  { name: "FAQ বাংলায়", href: "/docs/nextup-faq-bangla.pdf" },
  { name: "Facebook", href: CONTACT.facebook },
  { name: "Instagram", href: CONTACT.instagram },
];

/** Pages that end on white, so the footer needs its own space above the rule. */
const ENDS_ON_WHITE = ["/contact", "/book", "/packages"];

export default function SiteFooter() {
  const pathname = usePathname();
  const pad = ENDS_ON_WHITE.some((p) => pathname.startsWith(p));
  return (
    <footer className={`sx-yellow ${pad ? "pt-9" : ""}`}>
      <div className="sx-wrap">
        <div className="sx-footer-in">
          <div className="sx-foot">
            <Image src="/receipt/logo.png" alt="NextUp Mentor" width={120} height={68} className="block h-[68px] w-[120px]" />
            <nav className="sx-foot-links" aria-label="Footer">
              {NAV.map((l) => (
                <Link key={l.href} href={l.href}>{l.name}</Link>
              ))}
              <Link href="/book">Book a call</Link>
              <Link href="/portal/login">Student login</Link>
            </nav>
            <p>
              <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
              <br />
              <a href={CONTACT.emailHref}>{CONTACT.email}</a>
              <br />
              {CONTACT.hours}
            </p>
          </div>
          <div className="sx-foot-low">
            {LOW.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer">{l.name}</a>
            ))}
            <Link href="/crm">Staff login</Link>
            <span>© {new Date().getFullYear()} NextUp Mentor</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
