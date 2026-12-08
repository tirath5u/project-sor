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

  it("is listed in the sitemap", () => {
    const sitemap = readFileSync(path.join(SRC, "routes/sitemap[.]xml.ts"), "utf8");
    expect(sitemap).toContain(`path: "${copy.LL_GUIDE_PATH}"`);
  });
});
