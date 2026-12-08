import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

const BASE_URL = "https://sor.myproduct.life";

// Derived from `git log -1 --format=%cs -- <route file> [content/data file]`.
// Hardcoded because deployed builds do not have git history. Content sources are
// included for work, about, reconciliation, changes, and guide pages.

interface SitemapEntry {
  path: string;
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const entries: SitemapEntry[] = [
          { path: "/", lastmod: "2026-12-08", changefreq: "weekly", priority: "1.0" },
          { path: "/student", lastmod: "2026-12-08", changefreq: "weekly", priority: "0.9" },
          { path: "/student/advanced", lastmod: "2026-12-08", changefreq: "weekly", priority: "0.8" },
          { path: "/work", lastmod: "2026-09-27", changefreq: "monthly", priority: "0.8" },
          { path: "/reconciliation", lastmod: "2026-09-27", changefreq: "monthly", priority: "0.7" },
          { path: "/work/project-sor", lastmod: "2026-09-27", changefreq: "monthly", priority: "0.7" },
          { path: "/work/cod-annual-update", lastmod: "2026-09-27", changefreq: "monthly", priority: "0.7" },
          { path: "/work/sor-agent-contract", lastmod: "2026-09-27", changefreq: "monthly", priority: "0.7" },
          { path: "/about", lastmod: "2026-09-27", changefreq: "monthly", priority: "0.7" },
          { path: "/support", lastmod: "2026-10-06", changefreq: "monthly", priority: "0.5" },
          { path: "/privacy", lastmod: "2026-10-21", changefreq: "monthly", priority: "0.5" },
          { path: "/terms", lastmod: "2026-10-06", changefreq: "monthly", priority: "0.5" },
          { path: "/methodology", lastmod: "2026-12-08", changefreq: "monthly", priority: "0.8" },
          { path: "/lifecycle", lastmod: "2026-08-04", changefreq: "weekly", priority: "0.8" },
          { path: "/api-docs", lastmod: "2026-10-03", changefreq: "weekly", priority: "0.8" },
          { path: "/mcp-guide", lastmod: "2026-10-27", changefreq: "weekly", priority: "0.8" },
          { path: "/compare", lastmod: "2026-12-08", changefreq: "monthly", priority: "0.6" },
          { path: "/migration", lastmod: "2026-12-08", changefreq: "monthly", priority: "0.6" },
          { path: "/releases", lastmod: "2026-10-26", changefreq: "monthly", priority: "0.6" },
          { path: "/changes", lastmod: "2026-12-08", changefreq: "weekly", priority: "0.7" },
          { path: "/guides/schedule-of-reductions-calculator-2026-27", lastmod: "2026-12-08", changefreq: "monthly", priority: "0.8" },
          { path: "/guides/federal-student-loan-limits-2026-27", lastmod: "2026-12-08", changefreq: "monthly", priority: "0.8" },
          { path: "/guides/less-than-full-time-student-loan-reduction", lastmod: "2026-12-08", changefreq: "monthly", priority: "0.8" },
        ];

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

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
