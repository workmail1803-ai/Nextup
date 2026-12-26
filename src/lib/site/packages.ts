import type { Package } from "@/lib/supabase";

/** The five stops every package is drawn against. */
export const FARE_STOPS = ["Discovery call", "University match", "Offer letter", "Visa", "Departure"] as const;

export interface Milestone {
  /** Index into FARE_STOPS. */
  stop: number;
  amount: number;
  label: string;
}

export interface Fare {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  popular: boolean;
  from: number;
  to: number;
  milestones: Milestone[];
  includes: string[];
}

/** Which stretch of the journey each package covers. Prices, payments and
 *  features stay in the admin panel; only this stretch lives in code. */
const STRETCH: Record<string, { from: number; to: number }> = {
  nextstep: { from: 0, to: 2 },
  nextlevel: { from: 2, to: 3 },
  nextchapter: { from: 0, to: 4 },
};

// Payment stages are typed into a package's feature list, for example
// "After Visa: 1,20,000 BDT". Anything that doesn't match stays a feature.
const PAYMENT = /^\s*(file opening|after offer letter|after visa(?: approval)?)\s*:\s*([\d,]+)\s*(?:bdt|tk|৳)?\s*$/i;

export function toFare(pkg: Package): Fare {
  const known = STRETCH[pkg.title.trim().toLowerCase()];
  const milestones: Milestone[] = [];
  const includes: string[] = [];
  for (const feature of pkg.features ?? []) {
    const m = PAYMENT.exec(feature);
    if (!m) {
      if (feature.trim()) includes.push(feature.trim());
      continue;
    }
    const stage = m[1].toLowerCase();
    const amount = Number(m[2].replace(/,/g, ""));
    if (stage === "file opening") milestones.push({ stop: known?.from ?? 0, amount, label: "to open your file" });
    else if (stage === "after offer letter") milestones.push({ stop: 2, amount, label: "after your offer letter" });
    else milestones.push({ stop: 3, amount, label: "after your visa" });
  }
  milestones.sort((a, b) => a.stop - b.stop);
  return {
    id: pkg.id,
    title: pkg.title,
    subtitle: pkg.subtitle ?? "",
    price: Number(pkg.price),
    popular: pkg.is_popular,
    from: known?.from ?? 0,
    to: known?.to ?? Math.max(1, ...milestones.map((x) => x.stop)),
    milestones,
    includes,
  };
}
