import { UPDATES_LAST_CHECKED } from "@/lib/updates/updates";
import { EXAMPLES_LAST_REVIEWED, WORKED_EXAMPLES } from "@/lib/examples/examples";

export const BASE_URL = "https://sor.myproduct.life";

// Derived from `git log -1 --format=%cs -- <route file> [content/data file]`.
// Hardcoded because deployed builds do not have git history. Content sources are
// included for work, about, reconciliation, changes, and guide pages.
// /updates uses lastChecked from src/data/updates.json.

export interface SitemapEntry {
  path: string;
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

export const SITEMAP_ENTRIES: SitemapEntry[] = [
  { path: "/", lastmod: "2026-12-25", changefreq: "weekly", priority: "1.0" },
  { path: "/ask", lastmod: "2026-12-23", changefreq: "weekly", priority: "0.9" },
  { path: "/calculator", lastmod: "2026-12-23", changefreq: "weekly", priority: "0.9" },
  { path: "/bulk", lastmod: "2026-12-23", changefreq: "weekly", priority: "0.9" },
  { path: "/student/loan-limit-exception", lastmod: "2026-12-12", changefreq: "monthly", priority: "0.7" },
  { path: "/student", lastmod: "2026-12-25", changefreq: "weekly", priority: "0.9" },
  { path: "/student/advanced", lastmod: "2026-12-08", changefreq: "weekly", priority: "0.8" },
  { path: "/work", lastmod: "2026-09-27", changefreq: "monthly", priority: "0.8" },
  { path: "/reconciliation", lastmod: "2026-09-27", changefreq: "monthly", priority: "0.7" },
  { path: "/work/project-sor", lastmod: "2026-12-27", changefreq: "monthly", priority: "0.7" },
  { path: "/work/cod-annual-update", lastmod: "2026-12-27", changefreq: "monthly", priority: "0.7" },
  { path: "/work/sor-agent-contract", lastmod: "2026-12-27", changefreq: "monthly", priority: "0.7" },
  { path: "/about", lastmod: "2026-09-27", changefreq: "monthly", priority: "0.7" },
  { path: "/support", lastmod: "2026-10-06", changefreq: "monthly", priority: "0.5" },
  { path: "/privacy", lastmod: "2026-12-27", changefreq: "monthly", priority: "0.5" },
  { path: "/terms", lastmod: "2026-10-06", changefreq: "monthly", priority: "0.5" },
  { path: "/methodology", lastmod: "2026-12-08", changefreq: "monthly", priority: "0.8" },
  { path: "/lifecycle", lastmod: "2026-08-04", changefreq: "weekly", priority: "0.8" },
  { path: "/api-docs", lastmod: "2026-12-25", changefreq: "weekly", priority: "0.8" },
  { path: "/mcp-guide", lastmod: "2026-10-27", changefreq: "weekly", priority: "0.8" },
  { path: "/compare", lastmod: "2026-12-08", changefreq: "monthly", priority: "0.6" },
  { path: "/migration", changefreq: "monthly", priority: "0.6" },
  { path: "/releases", lastmod: "2026-10-26", changefreq: "monthly", priority: "0.6" },
  { path: "/updates", lastmod: UPDATES_LAST_CHECKED, changefreq: "weekly", priority: "0.7" },
  { path: "/changes", lastmod: "2026-12-08", changefreq: "weekly", priority: "0.7" },
  { path: "/guides/fsa-conference-december-2026", lastmod: "2026-12-19", changefreq: "monthly", priority: "0.8" },
  { path: "/guides/schedule-of-reductions-calculator-2026-27", lastmod: "2027-01-01", changefreq: "monthly", priority: "0.8" },
  { path: "/guides/federal-student-loan-limits-2026-27", lastmod: "2026-12-26", changefreq: "monthly", priority: "0.8" },
  { path: "/guides/less-than-full-time-student-loan-reduction", lastmod: "2026-12-08", changefreq: "monthly", priority: "0.8" },
  { path: "/guides/graduate-student-loans-2026-27", lastmod: "2026-12-25", changefreq: "monthly", priority: "0.8" },
  { path: "/guides/what-is-half-time-enrollment", lastmod: "2026-12-26", changefreq: "monthly", priority: "0.8" },
  { path: "/guides/parent-plus-loan-limits-2026-27", lastmod: "2026-12-25", changefreq: "monthly", priority: "0.8" },
  { path: "/guides/sor-calculation-formula", lastmod: "2026-12-25", changefreq: "monthly", priority: "0.8" },
  { path: "/guides/before-a-private-student-loan", lastmod: "2026-12-25", changefreq: "monthly", priority: "0.8" },
  { path: "/guides/nursing-professional-degree-loan-limits", lastmod: "2026-12-25", changefreq: "monthly", priority: "0.8" },
  { path: "/guides/failed-class-student-loan", lastmod: "2027-01-02", changefreq: "monthly", priority: "0.8" },
  { path: "/guides/financial-aid-suspension-sap-appeal", lastmod: "2027-01-01", changefreq: "monthly", priority: "0.8" },
  { path: "/examples", lastmod: "2026-12-25", changefreq: "weekly", priority: "0.9" },
  ...WORKED_EXAMPLES.map((e): SitemapEntry => ({
    path: `/examples/${e.slug}`,
    lastmod: e.reviewed ?? EXAMPLES_LAST_REVIEWED,
    changefreq: "monthly",
    priority: "0.8",
  })),
];

export function buildSitemapXml(entries: SitemapEntry[] = SITEMAP_ENTRIES): string {
  const urls = entries.map((e) =>
    [
      `  <url>`,
      `    <loc>${BASE_URL}${e.path}</loc>`,
      e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
      e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
      e.priority ? `    <priority>${e.priority}</priority>` : null,
      `  </url>`,
    ]
      .filter(Boolean)
      .join("\n"),
  );
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...urls,
    `</urlset>`,
  ].join("\n");
}
