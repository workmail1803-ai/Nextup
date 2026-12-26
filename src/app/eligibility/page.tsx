"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { evaluate } from "@/lib/eligibility/evaluate";
import type { ApplicantProfile } from "@/lib/eligibility/types";
import ProfileForm from "@/components/site/eligibility/ProfileForm";
import Matches from "@/components/site/eligibility/Matches";
import { CallToAction } from "@/components/site/parts";

// The directory carries about 10,000 universities. Loading it separately lets
// the form above answer taps first on a slow phone.
const Directory = dynamic(() => import("@/components/site/eligibility/Directory"));

export default function EligibilityPage() {
  const [profile, setProfile] = useState<ApplicantProfile | null>(null);
  const [country, setCountry] = useState("all");
  const [result, setResult] = useState<ReturnType<typeof evaluate> | null>(null);

  function check(p: ApplicantProfile) {
    setProfile(p);
    setResult(evaluate(p));
  }

  return (
    <>
      <section className="sx-yellow">
        <div className="sx-wrap sx-top">
          <div className="sx-two [--sx-cols:minmax(0,.9fr)_minmax(0,1.1fr)]">
            <div>
              <h1 className="sx-h1-side">Where can your grades take you?</h1>
              <p className="sx-lead mt-[26px]">
                Enter your results and see which programmes fit your profile. It&apos;s free, and you don&apos;t need an
                account.
              </p>
            </div>
            <div className="sx-panel self-start">
              <ProfileForm onSubmit={check} />
            </div>
          </div>
        </div>
      </section>

      {profile && result && <Matches profile={profile} result={result} onShowCountry={setCountry} />}

      <Directory country={country} onCountryChange={setCountry} />

      <CallToAction title="Not sure what your results mean? Ask us." />
    </>
  );
}
