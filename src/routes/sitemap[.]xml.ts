import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

const BASE_URL = "https://sor.myproduct.life";

// Single place to update the sitemap's <lastmod> values.
// Use the date the public pages last changed meaningfully.
const SITE_LAST_UPDATED = "2026-12-08";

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
          { path: "/", lastmod: SITE_LAST_UPDATED, changefreq: "weekly", priority: "1.0" },
          { path: "/student", lastmod: SITE_LAST_UPDATED, changefreq: "weekly", priority: "0.9" },
          { path: "/student/advanced", lastmod: SITE_LAST_UPDATED, changefreq: "weekly", priority: "0.8" },
          { path: "/work", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.8" },
          { path: "/reconciliation", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.7" },
          { path: "/work/project-sor", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.7" },
          { path: "/work/cod-annual-update", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.7" },
          { path: "/work/sor-agent-contract", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.7" },
          { path: "/about", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.7" },
          { path: "/support", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.5" },
          { path: "/privacy", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.5" },
          { path: "/terms", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.5" },
          { path: "/methodology", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.8" },
          { path: "/lifecycle", lastmod: SITE_LAST_UPDATED, changefreq: "weekly", priority: "0.8" },
          { path: "/api-docs", lastmod: SITE_LAST_UPDATED, changefreq: "weekly", priority: "0.8" },
          { path: "/mcp-guide", lastmod: SITE_LAST_UPDATED, changefreq: "weekly", priority: "0.8" },
          { path: "/compare", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.6" },
          { path: "/migration", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.6" },
          { path: "/releases", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.6" },
          { path: "/changes", lastmod: SITE_LAST_UPDATED, changefreq: "weekly", priority: "0.7" },
          { path: "/guides/schedule-of-reductions-calculator-2026-27", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.8" },
          { path: "/guides/federal-student-loan-limits-2026-27", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.8" },
          { path: "/guides/less-than-full-time-student-loan-reduction", lastmod: SITE_LAST_UPDATED, changefreq: "monthly", priority: "0.8" },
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
