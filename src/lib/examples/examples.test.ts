import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildSitemapXml } from "@/lib/seo/sitemap";
import { WORKED_EXAMPLES, exampleContent, findExample, termName, visibleVideo } from "./examples";

/** Reviewed amounts: [percent, year limit, term totals]. An engine change that moves one must be reviewed here. */
const REVIEWED: Record<string, [string, number, number[]]> = {
  "spring-loan-zero-below-half-time": ["72%", 14760, [10218, 0]],
  "graduate-6-credits-each-term": ["67%", 13735, [6867, 6868]],
  "masters-6-credits-full-time-12": ["50%", 10250, [5125, 5125]],
  "does-my-percentage-round-up": ["67%", 13735, [6868, 6867]],
  "full-time-is-6-taking-3-credits": ["50%", 10250, [5125, 5125]],
  "professional-9-credits-each-term": ["75%", 37500, [18750, 18750]],
  "graduate-7-credits-not-half": ["78%", 15990, [7995, 7995]],
  "first-year-9-credits-each-term": ["75%", 4125, [2062, 2063]],
  "half-time-fall-full-time-spring": ["75%", 4875, [2437, 2438]],
  "senior-half-time": ["50%", 3750, [1875, 1875]],
  "one-class-in-spring": ["63%", 4095, [3276, 0]],
  "independent-9-credits-each-term": ["75%", 9375, [4687, 4688]],
  "light-fall-heavier-spring": ["100%", 5500, [2750, 2750]],
  "credits-changed-after-fall-loan-paid": ["75%", 4125, []],
  "grad-plus-full-time": ["100%", 20500, [10250, 10250]],
  "loan-limit-exception-part-time": ["83%", 17015, [10209, 6806]],
  "grad-plus-smaller-request": ["67%", 13735, [6867, 6868]],
  "low-financial-need-subsidized": ["50%", 2750, [1375, 1375]],
  "quarter-school-three-terms": ["78%", 8190, [3510, 2340, 2340]],
};

describe("worked examples", () => {
  it("has a reviewed amount for every page and no duplicates", () => {
    expect(WORKED_EXAMPLES.map((e) => e.slug).sort()).toEqual(Object.keys(REVIEWED).sort());
  });

  it.each(WORKED_EXAMPLES.map((e) => [e.slug, e] as const))(
    "%s shows the reviewed amounts",
    (slug, example) => {
      const { figures, answer, why } = exampleContent(example);
      const [share, limit, terms] = REVIEWED[slug];
      expect(figures.share).toBe(share);
      expect(figures.limit).toBe(limit);
      if (example.showTerms !== false) {
        expect(figures.terms.map((t) => t.total)).toEqual(terms);
        expect(terms.reduce((a, b) => a + b, 0) + figures.unavailable).toBe(limit);
      }
      expect([answer, ...why].join(" ")).not.toMatch(/NaN|undefined|null/);
      expect(example.ask).toHaveLength(3);
    },
  );

  it("shows both limits when credits change after a payment", () => {
    const { before, figures } = exampleContent(
      findExample("credits-changed-after-fall-loan-paid")!,
    );
    expect([before!.share, before!.limit, figures.limit]).toEqual(["88%", 4840, 4125]);
  });

  it("shows both published Grad PLUS amounts, and does not reduce a smaller request", () => {
    const conflict = exampleContent(findExample("loan-limit-exception-part-time")!);
    expect(conflict.why.join(" ")).toContain("$22,825");
    expect(conflict.why.join(" ")).toContain("$25,718");
    expect(exampleContent(findExample("grad-plus-smaller-request")!).figures.gradPlus).toBe(10000);
  });

  it("shows full-time Grad PLUS as cost of attendance minus Unsubsidized", () => {
    const { figures, answer } = exampleContent(findExample("grad-plus-full-time")!);
    expect([figures.unsub, figures.gradPlus, figures.gradPlusHandbook]).toEqual([20500, 27500, undefined]);
    expect(answer).toContain("$48,000");
  });

  it("names quarters as quarters", () => {
    expect(termName(findExample("quarter-school-three-terms")!, 2, "Summer")).toBe("Quarter 3");
  });

  it("puts every page in the sitemap", () => {
    const xml = buildSitemapXml();
    expect(xml).toContain("<loc>https://sor.myproduct.life/examples</loc>");
    for (const e of WORKED_EXAMPLES) expect(xml).toContain(`/examples/${e.slug}</loc>`);
  });

  it("avoids loaded words and long dashes", () => {
    const src = path.resolve(__dirname, "..", "..");
    const all = [
      "lib/examples/examples.ts",
      "routes/examples.index.tsx",
      "routes/examples.$slug.tsx",
    ]
      .map((f) => readFileSync(path.join(src, f), "utf8"))
      .join("\n");
    expect(all).not.toMatch(/[\u2013\u2014]/);
    expect(all).not.toMatch(/\b(lost|maximize|unlock|loophole)\b/i);
  });
});

describe("scheduled videos", () => {
  it("shows a video only from its YouTube release time", () => {
    const e = findExample("does-my-percentage-round-up")!;
    expect(e.video?.publicAt).toBe("2026-12-26T17:00:00Z");
    expect(visibleVideo(e, Date.parse("2026-12-26T16:59:00Z"))).toBeUndefined();
    expect(visibleVideo(e, Date.parse("2026-12-26T17:00:00Z"))?.youtubeId).toBe("LuaMK1E85Rg");
  });
  it("keeps already public videos visible and gives every video its own example", () => {
    expect(visibleVideo(findExample("spring-loan-zero-below-half-time")!, 0)?.youtubeId).toBe("vSZumvIzx1A");
    const ids = WORKED_EXAMPLES.flatMap((e) => (e.video ? [e.video.youtubeId] : []));
    expect(ids).toEqual(["vSZumvIzx1A", "LuaMK1E85Rg", "nNRzvrr-f1c"]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
