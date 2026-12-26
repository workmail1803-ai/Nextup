import { MetadataRoute } from "next";
import { COUNTRY_SLUGS } from "@/lib/seo/countries";
import { loadAdmissions } from "@/lib/admissions/store";

export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = "https://nextupmentor.com";
    const now = new Date();

    const staticPages: MetadataRoute.Sitemap = [
        { url: baseUrl, lastModified: now, changeFrequency: "weekly", priority: 1 },
        { url: `${baseUrl}/services`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
        { url: `${baseUrl}/destinations`, lastModified: now, changeFrequency: "monthly", priority: 0.85 },
        { url: `${baseUrl}/universities`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
        { url: `${baseUrl}/eligibility`, lastModified: now, changeFrequency: "monthly", priority: 0.85 },
        { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
        { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    ];

    // Dedicated country landing pages (Italy, Lithuania, Germany, Poland, Hungary).
    const countryPages: MetadataRoute.Sitemap = COUNTRY_SLUGS.map((slug) => ({
        url: `${baseUrl}/destinations/${slug}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.9,
    }));

    // Only universities whose own dates we have. The other pages exist for
    // visitors but would be thin results for a search engine.
    const { windows } = await loadAdmissions();
    const universityPages: MetadataRoute.Sitemap = [...new Set(windows.flatMap((w) => w.university ?? []))].map((slug) => ({
        url: `${baseUrl}/universities/${slug}`,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.8,
    }));

    return [...staticPages, ...countryPages, ...universityPages];
}
