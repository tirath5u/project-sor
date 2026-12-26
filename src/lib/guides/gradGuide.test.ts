import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildSitemapXml } from "@/lib/seo/sitemap";
import { GRAD_DESCRIPTION, GRAD_EXAMPLES, GRAD_GUIDE_URL, GRAD_LIMITS, GRAD_TABLES, GRAD_TITLE } from "./gradGuide";

describe("graduate guide", () => {
  it("shows the reviewed full-time limits", () => {
    expect(GRAD_LIMITS).toEqual({ graduate: 20500, professional: 50000, exception: 20500 });
  });
  it("shows the reviewed amount for every credit load", () => {
    const seen = GRAD_TABLES.map((t) => t.rows.map((r) => [r.credits, r.share, r.limit]));
    expect(seen).toEqual([
      [[9, "100%", 20500], [8, "89%", 18245], [7, "78%", 15990], [6, "67%", 13735], [5, "56%", 11480]],
      [[12, "100%", 50000], [10, "83%", 41500], [9, "75%", 37500], [8, "67%", 33500], [6, "50%", 25000]],
    ]);
  });
  it("lists the professional and Grad PLUS examples and is in the sitemap", () => {
    const slugs = GRAD_EXAMPLES.map((e) => e.slug);
    expect(slugs).toContain("professional-9-credits-each-term");
    expect(slugs).toContain("grad-plus-full-time");
    expect(buildSitemapXml()).toContain(`<loc>${GRAD_GUIDE_URL}</loc>`);
  });
  it("fits search results and avoids long dashes", () => {
    expect(GRAD_TITLE.length).toBeLessThanOrEqual(60);
    expect(GRAD_DESCRIPTION.length).toBeLessThanOrEqual(158);
    const src = path.resolve(__dirname, "..", "..");
    for (const f of ["lib/guides/gradGuide.ts", "routes/guides.graduate-student-loans-2026-27.tsx"]) {
      expect(readFileSync(path.join(src, f), "utf8")).not.toMatch(/[\u2013\u2014]|part-time/i);
    }
  });
});

describe("graduate guide videos", () => {
  it("shows the law and MBA videos only from their YouTube release times", async () => {
    const { GRAD_VIDEOS } = await import("./gradGuide");
    const { visibleVideo } = await import("@/lib/examples/examples");
    const shown = (iso: string) => GRAD_VIDEOS.filter((v) => visibleVideo({ video: v }, Date.parse(iso))).map((v) => v.youtubeId);
    expect(shown("2026-12-30T16:59:00Z")).toEqual([]);
    expect(shown("2026-12-30T17:00:00Z")).toEqual(["FQix2yVYsDw"]);
    expect(shown("2027-01-15T17:00:00Z")).toEqual(["FQix2yVYsDw", "hNrcROzBxpQ"]);
  });
});
