import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import * as copy from "./ltftGuide";

const SRC = path.resolve(__dirname, "..", "..");

describe("less than full-time guide", () => {
  it("has no en or em dash characters in the copy module or route", () => {
    for (const f of ["lib/guides/ltftGuide.ts", "routes/guides.less-than-full-time-student-loan-reduction.tsx"]) {
      expect(readFileSync(path.join(SRC, f), "utf8"), f).not.toMatch(/[\u2013\u2014]/);
    }
  });

  it("prints no dollar amounts", () => {
    const all = JSON.stringify(copy);
    expect(all).not.toMatch(/\$\d/);
  });

  it("ends the regulation quote with an ellipsis", () => {
    expect(copy.LTFT_QUOTE.text.endsWith("...")).toBe(true);
  });

  it("is listed in the sitemap", () => {
    const sitemap = readFileSync(path.join(SRC, "routes/sitemap[.]xml.ts"), "utf8");
    expect(sitemap).toContain(`path: "${copy.LTFT_GUIDE_PATH}"`);
  });
});
