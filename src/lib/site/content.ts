/**
 * Facts and links the public pages share, so a change here reaches every page.
 * Cost, intake and work figures come from the country guides
 * (src/lib/seo/countries.ts) and the destinations list in the admin panel.
 */

export const CONTACT = {
  phone: "+880 1726 867991",
  phoneHref: "tel:+8801726867991",
  whatsapp: "https://wa.me/8801726867991",
  email: "nextupmentor@gmail.com",
  emailHref: "mailto:nextupmentor@gmail.com",
  hours: "Saturday to Thursday, 10 AM to 8 PM",
  facebook: "https://www.facebook.com/profile.php?id=61585820771768",
  instagram: "https://www.instagram.com/nextup_mentor",
} as const;

export const NAV = [
  { name: "Services", href: "/services" },
  { name: "Universities", href: "/universities" },
  { name: "Eligibility", href: "/eligibility" },
  { name: "Destinations", href: "/destinations" },
  { name: "About", href: "/about" },
  { name: "Contact", href: "/contact" },
] as const;

export interface SiteDestination {
  name: string;
  /** Slug of the country guide, when one exists. */
  guide: string | null;
  universities: string | null;
  intake: string;
  tuition: string;
  /** True where public tuition can be zero. Drives the red underline. */
  zeroTuition?: boolean;
  living: string;
  livingNote?: string;
  goodToKnow: string;
  work: string;
  about: string;
}

const ASK = "Ask us";

export const DESTINATIONS: SiteDestination[] = [
  {
    name: "Italy",
    guide: "italy",
    universities: "Bologna, Sapienza, Padua",
    intake: "September",
    tuition: "€0 to €4,000",
    zeroTuition: true,
    living: "€450 to €800",
    goodToKnow: "12-month stay after graduating",
    work: "20 hours a week",
    about:
      "Regional DSU scholarships can cover tuition, a monthly stipend, meals and housing. Hundreds of degrees are taught in English.",
  },
  {
    name: "Germany",
    guide: "germany",
    universities: "RWTH Aachen, TU Berlin, Hannover",
    intake: "Summer, winter",
    tuition: "Mostly €0",
    zeroTuition: true,
    living: "About €992",
    livingNote: "from a blocked account",
    goodToKnow: "18-month stay after graduating",
    work: "140 full days a year",
    about:
      "Tuition-free public universities and strong engineering, IT and research. Many Master's programmes are in English.",
  },
  {
    name: "Lithuania",
    guide: "lithuania",
    universities: "Vilnius, Vytautas Magnus, Mykolas Romeris",
    intake: "September, February",
    tuition: "€1,500 to €5,500",
    living: "€400 to €650",
    goodToKnow: "Work available after graduating",
    work: "Part-time",
    about:
      "High acceptance for well-prepared applicants, mostly English-taught, and one of Europe's safest countries.",
  },
  {
    name: "Poland",
    guide: "poland",
    universities: "Warsaw, Jagiellonian, AGH Krakow",
    intake: "October, February",
    tuition: "€2,000 to €4,500",
    living: "€350 to €600",
    goodToKnow: "Schengen area",
    work: "Part-time, full-time in holidays",
    about:
      "One of Europe's fastest-growing economies, with a wide range of Bachelor's and Master's degrees taught in English.",
  },
  {
    name: "Hungary",
    guide: "hungary",
    universities: "Debrecen, Szeged, ELTE Budapest",
    intake: "September, February",
    tuition: "€2,000 to €5,000",
    living: "€400 to €600",
    goodToKnow: "Schengen area",
    work: "Part-time",
    about:
      "A central base for travelling around Europe, with merit and government scholarship routes for strong applicants.",
  },
  {
    // No country guide yet. Intake, living cost and universities are unknown,
    // and saying so is better than guessing.
    name: "Denmark",
    guide: null,
    universities: null,
    intake: ASK,
    tuition: "€8,000 to €16,000",
    living: ASK,
    goodToKnow: "Work up to 90 hours a month",
    work: "90 hours a month",
    about:
      "You can bring your spouse from the beginning, and they can work without a weekly hour limit.",
  },
];

export const QUESTIONS = [
  {
    bn: "টাকা কাকে দেব?",
    en: "Who do I pay?",
    a: "The university and the embassy, yourself. There's no middle-man markup and no hidden fee.",
  },
  {
    bn: "কত খরচ হবে?",
    en: "What will it cost?",
    a: "Public tuition in Italy is €0 to €4,000 a year. Living costs run from about €350 to €800 a month, depending on the country.",
  },
  {
    bn: "IELTS লাগবে?",
    en: "Do I need IELTS?",
    a: "Most English-taught programmes in Italy ask for 6.0 to 6.5. Some universities accept a Medium of Instruction certificate instead.",
  },
  {
    bn: "কাজ করতে পারব?",
    en: "Can I work while I study?",
    a: "In Italy, yes. A student residence permit allows up to 20 hours a week.",
  },
  {
    bn: "পৌঁছানোর পর?",
    en: "What happens after I land?",
    a: "We help with housing, a bank account and your residence permit, and a student community is waiting.",
  },
] as const;

/** A student photo already uploaded through the admin panel. */
export const STUDENT_PHOTO = {
  src: "https://owinpapcuwywxlmzomrr.supabase.co/storage/v1/object/public/feature-photos/e87bd0d3-f837-4e63-8179-ba981ff1f90a.jpg",
  alt: "A student in a dark T-shirt on a balcony above tiled roofs, holding up a passport",
} as const;
