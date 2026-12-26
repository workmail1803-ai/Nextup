"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";

/** Filters live in the address, so a filtered board can be shared or bookmarked. */
export default function BoardFilters({ countries }: { countries: string[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function set(name: string, value: string) {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete("show");
    start(() => router.replace(`/universities?${next}`, { scroll: false }));
  }

  return (
    <div className="grid grid-cols-2 gap-5 lg:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))]" aria-busy={pending}>
      <label className="sx-field col-span-2 lg:col-span-1">
        University or subject
        <input
          className="sx-input"
          type="search"
          value={query}
          placeholder="Padua, or data science"
          onChange={(e) => {
            const value = e.target.value;
            setQuery(value);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => set("q", value.trim()), 350);
          }}
        />
      </label>
      <label className="sx-field">
        Country
        <select className="sx-input" value={params.get("country") ?? ""} onChange={(e) => set("country", e.target.value)}>
          <option value="">All countries</option>
          {countries.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="sx-field">
        Level
        <select className="sx-input" value={params.get("level") ?? ""} onChange={(e) => set("level", e.target.value)}>
          <option value="">Any level</option>
          <option value="Bachelor">Bachelor&apos;s</option>
          <option value="Master">Master&apos;s</option>
          <option value="PhD">PhD</option>
        </select>
      </label>
      <p className="sr-only" role="status">{pending ? "Updating the list" : ""}</p>
    </div>
  );
}
