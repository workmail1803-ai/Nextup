"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Route prefixes that render their own internal chrome and stylesheet. */
const INTERNAL_PREFIXES = ["/admin", "/staff_portal", "/crm", "/portal"];

/** True on the public site, false on the admin, CRM and student portal. */
export function useIsPublicRoute() {
  const pathname = usePathname();
  return !INTERNAL_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/**
 * Puts the public design (src/styles/site.css, scoped to `.site`) around public
 * routes only, so the internal tools keep their own look.
 */
export default function SiteFrame({ children }: { children: ReactNode }) {
  const isPublic = useIsPublicRoute();
  return isPublic ? <div className="site">{children}</div> : <>{children}</>;
}
