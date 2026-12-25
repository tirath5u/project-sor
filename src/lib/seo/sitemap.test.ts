import { describe, expect, it } from "vitest";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { buildSitemapXml } from "./sitemap";
import { UPDATES_LAST_CHECKED } from "@/lib/updates/updates";

describe("sitemap", () => {
  const xml = buildSitemapXml();
  const urls = new XMLParser().parse(xml).urlset.url as Array<{ loc: string; lastmod?: string }>;

  it("is valid XML", () => {
    expect(XMLValidator.validate(xml)).toBe(true);
  });

  it("lists the public migration review once on the canonical site", () => {
    expect(urls.filter((u) => u.loc === "https://sor.myproduct.life/migration")).toHaveLength(1);
  });

  it("lists every page on the canonical site origin", () => {
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(new URL(url.loc).origin).toBe("https://sor.myproduct.life");
    }
  });

  it("lists /updates once with a valid lastmod from the data file", () => {
    const hits = urls.filter((u) => u.loc === "https://sor.myproduct.life/updates");
    expect(hits).toHaveLength(1);
    expect(hits[0].lastmod).toBe(UPDATES_LAST_CHECKED);
    expect(hits[0].lastmod).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("does not list the feed and keeps every lastmod well formed", () => {
    expect(urls.some((u) => u.loc.endsWith("/updates.xml"))).toBe(false);
    for (const u of urls) if (u.lastmod) expect(u.lastmod).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
