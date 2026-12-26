"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

/**
 * The one student count on the public site. It reads the figure set in
 * Admin → Home figures, so two pages can never disagree about it.
 */
export default function StudentsGuided() {
  const [stat, setStat] = useState({ value: 220, since: "2023" });

  useEffect(() => {
    let alive = true;
    supabase
      .from("site_stats")
      .select("value, note")
      .eq("key", "students_guided")
      .eq("is_active", true)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive || !data?.value) return;
        const year = /\b(20\d\d)\b/.exec(data.note ?? "")?.[1];
        setStat((s) => ({ value: Number(data.value), since: year ?? s.since }));
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <>
      Since {stat.since} we&apos;ve guided <strong>more than {stat.value.toLocaleString("en-US")} students</strong>.
    </>
  );
}
