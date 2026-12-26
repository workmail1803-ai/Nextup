import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Eligibility Check — Match Your Profile to Global Programs",
  description:
    "Enter your HSC GPA or CGPA and your English score to see which study-abroad programmes fit your profile, and browse over 10,000 universities by country, tuition and IELTS. Free, and your answers stay in your browser.",
  alternates: {
    canonical: "https://nextupmentor.com/eligibility",
  },
  openGraph: {
    title: "Eligibility Check — NextUp Mentor",
    description:
      "Instantly match your academic profile to eligible global university programs. Indicative results with honest next steps.",
    url: "https://nextupmentor.com/eligibility",
  },
};

export default function EligibilityLayout({ children }: { children: React.ReactNode }) {
  return children;
}
