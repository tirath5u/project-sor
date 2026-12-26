import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import * as copy from "./loanLimitsGuide";

const SRC = path.resolve(__dirname, "..", "..");

describe("federal loan limits guide", () => {
  it("has no en or em dash characters in the copy module", () => {
    const text = readFileSync(path.join(SRC, "lib/guides/loanLimitsGuide.ts"), "utf8");
    expect(text).not.toMatch(/[\u2013\u2014]/);
  });

  it("shows $20,000 only inside a quote", () => {
    const quoteHits = copy.LL_SECTIONS.flatMap((s) => s.quotes).filter((q) => q.text.includes("$20,000"));
    expect(quoteHits).toHaveLength(1);
    const nonQuote = [
      copy.LL_TITLE,
      copy.LL_DESCRIPTION,
      ...copy.LL_INTRO,
      ...copy.LL_NOT_COVERED,
      copy.LL_DISCLAIMER,
      ...copy.LL_SECTIONS.flatMap((s) => [s.heading, ...s.paragraphs, s.source?.label ?? ""]),
      ...copy.LL_SOURCES.map((s) => s.label),
    ];
    expect(nonQuote.some((t) => t.includes("$20,000"))).toBe(false);
  });

  it("shows the 2026-27 yearly limits from the calculator, matching the Handbook tables", () => {
    expect(copy.LL_ANNUAL_TABLE.rows).toEqual([
      ["Undergraduate, first year", "$5,500 (up to $3,500 subsidized)", "$9,500 (up to $3,500 subsidized)"],
      ["Undergraduate, second year", "$6,500 (up to $4,500 subsidized)", "$10,500 (up to $4,500 subsidized)"],
      ["Undergraduate, third year and beyond", "$7,500 (up to $5,500 subsidized)", "$12,500 (up to $5,500 subsidized)"],
      ["Graduate", "$20,500 unsubsidized", "$20,500 unsubsidized"],
      ["Professional", "$50,000 unsubsidized", "$50,000 unsubsidized"],
    ]);
    expect(copy.LL_TITLE.length).toBeLessThanOrEqual(60);
    expect(copy.LL_DESCRIPTION.length).toBeLessThanOrEqual(160);
  });

  it("quotes every lifetime limit and keeps plain wording", () => {
    const quotes = copy.LL_SECTIONS.flatMap((s) => s.quotes.map((q) => q.text)).join(" ");
    for (const n of ["$31,000", "$57,500", "$100,000", "$200,000", "$257,500", "$65,000"]) expect(quotes).toContain(n);
    const all = JSON.stringify([copy.LL_TITLE, copy.LL_DESCRIPTION, copy.LL_INTRO, copy.LL_SECTIONS]);
    expect(all).not.toMatch(/part-time/i);
  });

  it("answers the FAFSA question right after the table", () => {
    const ids = copy.LL_SECTIONS.map((s) => s.id);
    expect(ids.slice(0, 2)).toEqual(["at-a-glance", "fafsa"]);
  });

  it("is listed in the sitemap", () => {
    const sitemap = readFileSync(path.join(SRC, "lib/seo/sitemap.ts"), "utf8");
    expect(sitemap).toContain(`path: "${copy.LL_GUIDE_PATH}"`);
  });
});
