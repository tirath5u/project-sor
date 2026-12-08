import { CHANGES, type ChangeEntry } from "@/data/changes";

export const SITE_URL = "https://sor.myproduct.life";
export const FEED_TITLE = "SOR Calculator: what changed";
export const FEED_DESCRIPTION =
  "Federal rule and guidance changes that touch the Direct Loan Schedule of Reductions, and calculator releases that respond to them.";

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function toRfc822(date: string): string {
  return new Date(`${date}T12:00:00Z`).toUTCString();
}

export function absoluteUrl(url: string): string {
  return url.startsWith("/") ? `${SITE_URL}${url}` : url;
}

export function buildChangesRss(entries: ChangeEntry[] = CHANGES): string {
  const items = entries.map((e) => {
    const link = `${SITE_URL}/changes#${e.id}`;
    return [
      "    <item>",
      `      <title>${escapeXml(e.title)}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <guid isPermaLink="false">sor-changes-${escapeXml(e.id)}</guid>`,
      `      <pubDate>${toRfc822(e.date)}</pubDate>`,
      `      <description>${escapeXml(`${e.summary} Status: ${e.status}. Affects calculator: ${e.affectsCalculator}.`)}</description>`,
      "    </item>",
    ].join("\n");
  });
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">`,
    "  <channel>",
    `    <title>${escapeXml(FEED_TITLE)}</title>`,
    `    <link>${SITE_URL}/changes</link>`,
    `    <description>${escapeXml(FEED_DESCRIPTION)}</description>`,
    `    <language>en-us</language>`,
    `    <atom:link href="${SITE_URL}/changes.xml" rel="self" type="application/rss+xml"/>`,
    ...items,
    "  </channel>",
    "</rss>",
  ].join("\n");
}
