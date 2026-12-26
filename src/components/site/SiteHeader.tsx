"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/site/content";

export default function SiteHeader() {
  const pathname = usePathname();
  // Remember which page the menu was opened on, so following a link closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenOn(null);
      button.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const current = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined);

  return (
    <header className="sx-header">
      <div className="sx-wrap sx-header-in">
        <Link href="/" aria-label="NextUp Mentor home">
          <Image src="/receipt/logo.png" alt="" width={120} height={68} priority className="block h-[68px] w-[120px]" />
        </Link>

        <nav className="sx-nav" aria-label="Main">
          {NAV.map((l) => (
            <Link key={l.href} href={l.href} aria-current={current(l.href)}>
              {l.name}
            </Link>
          ))}
          <Link href="/portal/login">Student login</Link>
          <Link href="/book" className="sx-btn">
            Book a free call
          </Link>
        </nav>

        <button
          ref={button}
          type="button"
          className="sx-btn sx-btn-s sx-menu-btn"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpenOn(open ? null : pathname)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && (
        <nav id="site-menu" className="sx-menu" aria-label="Main">
          {NAV.map((l) => (
            <Link key={l.href} href={l.href} aria-current={current(l.href)} onClick={() => setOpenOn(null)}>
              {l.name}
            </Link>
          ))}
          <Link href="/portal/login">Student login</Link>
          <Link href="/book" className="sx-btn my-3 w-full" onClick={() => setOpenOn(null)}>
            Book a free call
          </Link>
        </nav>
      )}
    </header>
  );
}
