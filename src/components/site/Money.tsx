"use client";

import { useCurrency } from "@/context/CurrencyContext";

/** A price stored in BDT, shown in the visitor's chosen currency. */
export function Money({ bdt }: { bdt: number }) {
  const { currency, convertPrice } = useCurrency();
  const n = convertPrice(bdt).toLocaleString("en-US");
  return <>{currency === "BDT" ? `BDT ${n}` : `€${n}`}</>;
}

export function CurrencyChoice() {
  const { currency, setCurrency } = useCurrency();
  return (
    <div role="group" aria-label="Show prices in" className="sx-seg">
      {(["BDT", "EUR"] as const).map((c) => (
        <button key={c} type="button" className="sx-chip" aria-pressed={currency === c} onClick={() => setCurrency(c)}>
          {c}
        </button>
      ))}
    </div>
  );
}
