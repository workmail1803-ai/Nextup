import type { Metadata } from "next";
import { Anek_Bangla, Archivo, Fraunces, IBM_Plex_Mono, Inter } from "next/font/google";
import JsonLd from "@/components/JsonLd";
import Providers from "./providers";
import { TopChrome, BottomChrome } from "@/components/chrome/SiteChrome";
import SiteFrame from "@/components/chrome/SiteFrame";
import "./globals.css";
import "../styles/site.css";

// Public site. Archivo carries a width axis: headings are set wide (125%).
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const anekBangla = Anek_Bangla({
  variable: "--font-bangla",
  subsets: ["bengali"],
  display: "swap",
  preload: false,
});

// The three faces below belong to the student portal and staff tools. They are
// not preloaded, so visitors to the public site never download them.

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  preload: false,
});

// Utility face for the student portal: reference numbers, dates, statuses.
// IBM Plex was drawn for institutional documentation, which is exactly the
// register the portal's "case file" framing needs.
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  preload: false,
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL("https://nextupmentor.com"),
  title: {
    default: "Italy & Lithuania Study Abroad Agency in Bangladesh | NextUp Mentor",
    template: "%s | NextUp Mentor",
  },
  description:
    "NextUp Mentor is a student-led study abroad agency in Bangladesh for Italy, Lithuania, Germany and Europe. Honest guidance on university admission, scholarships and student visas — from mentors who made the journey themselves.",
  keywords: [
    "NextUp Mentor",
    "nextupmentor",
    "Italy study abroad agency",
    "Lithuania study abroad agency",
    "Italy agency Bangladesh",
    "Lithuania agency Bangladesh",
    "study abroad agency Bangladesh",
    "study in Italy from Bangladesh",
    "study in Lithuania from Bangladesh",
    "European study abroad agency",
    "student visa agency Bangladesh",
    "study in Europe",
    "European universities",
    "Germany study abroad agency",
    "study consultancy Bangladesh",
  ],
  authors: [{ name: "NextUp Mentor" }],
  creator: "NextUp Mentor",
  publisher: "NextUp Mentor",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://nextupmentor.com",
    siteName: "NextUp Mentor",
    title: "Italy & Lithuania Study Abroad Agency in Bangladesh | NextUp Mentor",
    description:
      "Student-led study abroad agency for Italy, Lithuania, Germany and Europe. Honest guidance on admission, scholarships and student visas — from mentors who made the journey.",
    images: [
      { url: "/icon.png", width: 512, height: 512, alt: "NextUp Mentor — study abroad agency" },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Italy & Lithuania Study Abroad Agency | NextUp Mentor",
    description:
      "Student-led study abroad agency for Italy, Lithuania & Europe — admission, scholarships and visa guidance from Bangladesh.",
    images: ["/icon.png"],
  },
  alternates: { canonical: "https://nextupmentor.com" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${anekBangla.variable} ${fraunces.variable} ${inter.variable} ${plexMono.variable}`}
      data-scroll-behavior="smooth"
    >
      <body className="antialiased">
        <JsonLd />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-5 focus:py-2.5 focus:text-on-ink focus:shadow-[var(--shadow-lg)]"
        >
          Skip to content
        </a>
        <Providers>
          <SiteFrame>
            <TopChrome />
            <main id="main">{children}</main>
            <BottomChrome />
          </SiteFrame>
        </Providers>
      </body>
    </html>
  );
}
