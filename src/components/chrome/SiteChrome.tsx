"use client";

import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import FloatingContact from "@/components/FloatingContact";
import ChatBot from "@/components/ChatBot";
import { useIsPublicRoute } from "./SiteFrame";

/** Public-site chrome. Suppressed on the internal dashboards. */
export function TopChrome() {
  return useIsPublicRoute() ? <SiteHeader /> : null;
}

export function BottomChrome() {
  if (!useIsPublicRoute()) return null;
  return (
    <>
      <SiteFooter />
      <FloatingContact />
      <ChatBot />
    </>
  );
}
