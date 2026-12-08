import { SITE_URL, absoluteUrl, escapeXml, toRfc822 } from "@/lib/changes/rss";
import type { UpdateEntry } from "./types";
import { UPDATES } from "./updates";

export const UPDATES_FEED_TITLE = "Aid Rule Watch: new federal student aid items, in plain English";
export const UPDATES_FEED_DESCRIPTION =
  "Plain-English summaries of new federal student aid and 1098-T items from official sources. Not legal advice. Not affiliated with or endorsed by the U.S. Department of Education or the IRS.";

export function updateItemDescription(e: UpdateEntry): string {
  let d = `${e.whatChanged} What it means for schools: ${e.whatItMeans}`;
  if (e.unclear.length > 0) d += ` Not yet clear: ${e.unclear.join(" ")}`;
  return d;
}

export function buildUpdatesRss(entries: UpdateEntry[] = UPDATES): string {
  const items = entries.map((e) =>
    [
      "    <item>",
      `      <title>${escapeXml(e.title)}</title>`,
      `      <link>${escapeXml(absoluteUrl(e.url))}</link>`,
      `      <guid isPermaLink="false">${escapeXml(`${SITE_URL}/updates#${e.id}`)}</guid>`,
      `      <pubDate>${toRfc822(e.date)}</pubDate>`,
      `      <description>${escapeXml(updateItemDescription(e))}</description>`,
      "    </item>",
    ].join("\n"),
  );
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">`,
    "  <channel>",
    `    <title>${escapeXml(UPDATES_FEED_TITLE)}</title>`,
    `    <link>${SITE_URL}/updates</link>`,
    `    <description>${escapeXml(UPDATES_FEED_DESCRIPTION)}</description>`,
    `    <language>en-us</language>`,
    `    <atom:link href="${SITE_URL}/updates.xml" rel="self" type="application/rss+xml"/>`,
    ...items,
    "  </channel>",
    "</rss>",
  ].join("\n");
}
