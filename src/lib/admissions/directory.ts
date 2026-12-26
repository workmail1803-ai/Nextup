import { DIRECTORY, type DirectoryUniversity } from "@/lib/eligibility/universities";

function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const bySlug = new Map<string, DirectoryUniversity>();
const slugs = new Map<string, string>();
const byHost = new Map<string, string>();
/** Every ending of every web address, or null where universities share one. */
const bySite = new Map<string, string | null>();

/** The directory's names come from open data. These are the ones students know. */
const NAMES: Record<string, string> = {
  "rwth-aachen.de": "RWTH Aachen University",
  "uni-hannover.de": "Leibniz University Hannover",
  "sdu.dk": "University of Southern Denmark (SDU)",
  "elte.hu": "Eötvös Loránd University (ELTE)",
  "pte.hu": "University of Pécs",
  "agh.edu.pl": "AGH University of Krakow",
};

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\d?\./, "");
  } catch {
    return url;
  }
}

// Several names repeat across countries, so a repeat gets its country added, and
// then its web address. Web addresses are unique, which settles every case.
for (const entry of DIRECTORY) {
  const site = hostOf(entry.website);
  const u = NAMES[site] ? { ...entry, name: NAMES[site] } : entry;
  const plain = slugify(u.name) || slugify(site);
  const slug = [plain, `${plain}-${slugify(u.country)}`, `${plain}-${slugify(site)}`].find((s) => !bySlug.has(s)) ?? `${plain}-${slugify(u.id)}`;
  bySlug.set(slug, u);
  slugs.set(u.id, slug);
  // "agh.edu.pl" belongs to one university, "edu.pl" to a hundred. Shared endings
  // are marked null, so an address can never be filed under the wrong one.
  if (!byHost.has(site)) byHost.set(site, slug);
  const parts = site.split(".");
  for (let i = 0; i < parts.length - 1; i++) {
    const ending = parts.slice(i).join(".");
    bySite.set(ending, bySite.has(ending) && bySite.get(ending) !== slug ? null : slug);
  }
}

export const slugOf = (u: DirectoryUniversity) => slugs.get(u.id)!;
export const universityBySlug = (slug: string) => bySlug.get(slug) ?? null;
/** The slug of the university this web address belongs to, e.g. "apply.unipd.it". */
export function slugBySite(host: string): string | null {
  const parts = host.split(".");
  for (let i = 0; i < parts.length - 1; i++) {
    const ending = parts.slice(i).join(".");
    const slug = byHost.get(ending) ?? bySite.get(ending);
    if (slug !== undefined) return slug;
  }
  return null;
}
export const ALL_SLUGS = bySlug;
