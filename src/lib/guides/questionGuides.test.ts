import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildSitemapXml } from "@/lib/seo/sitemap";
import { PROGRESS_APPEAL_GUIDE, FAILED_CLASS_GUIDE, FORMULA_GUIDE, HALF_TIME_GUIDE, PARENT_PLUS_GUIDE, NURSING_GUIDE, PRIVATE_LOAN_GUIDE, QUESTION_GUIDES, guideUrl } from "./questionGuides";

const words = (g: (typeof QUESTION_GUIDES)[number]) => JSON.stringify([g.answer, g.sections]);

describe("question guides", () => {
  it.each(QUESTION_GUIDES)("$slug fits search results, is in the sitemap, and uses plain wording", (g) => {
    expect(g.title.length).toBeLessThanOrEqual(60);
    expect(g.description.length).toBeLessThanOrEqual(160);
    expect(buildSitemapXml()).toContain(`<loc>${guideUrl(g)}</loc>`);
    expect(words(g)).not.toMatch(/[\u2013\u2014]|part-time/i);
  });
  it("has a page for every guide", () => {
    for (const g of QUESTION_GUIDES) {
      const page = readFileSync(path.resolve(__dirname, `../../routes/guides.${g.slug}.tsx`), "utf8");
      expect(page).toContain(`"/guides/${g.slug}"`);
    }
  });
  it("links every guide from the home page", () => {
    const home = readFileSync(path.resolve(__dirname, "../../routes/index.tsx"), "utf8");
    for (const g of QUESTION_GUIDES) expect(home).toContain(`slug: "${g.slug}"`);
  });
  it("shows the reviewed formula rows", () => {
    const table = FORMULA_GUIDE.sections.find((s) => s.table)!.table!;
    expect(table.rows).toEqual([
      ["First-year dependent", "18 of 24", "75%", "$5,500", "$4,125"],
      ["Graduate", "12 of 18", "67%", "$20,500", "$13,735"],
      ["Professional", "18 of 24", "75%", "$50,000", "$37,500"],
      ["Graduate, spring below half time", "13 of 18", "72%", "$20,500", "$14,760"],
    ]);
    expect(words(FORMULA_GUIDE)).toContain("$10,250");
  });
  it("shows how the full-time number changes the share", () => {
    expect(words(PRIVATE_LOAN_GUIDE)).toContain("Taking 3 credits is 50% of full time when full time is 6");
  });
  it("separates an earned F from an F for not attending", () => {
    expect(FAILED_CLASS_GUIDE.answer).toMatch(/^Not automatically\./);
    expect(words(FAILED_CLASS_GUIDE)).toMatch(/Not by itself\..*enrolled in, not the credits you passed/);
    expect(words(FAILED_CLASS_GUIDE)).toContain("An F for not attending isn't the same as an F you earned");
    expect(words(FAILED_CLASS_GUIDE)).toContain(`21 of 24, or ${Math.round((21 / 24) * 100)}%`);
  });
  it("shows how failed classes change pace, and says the school sets the number", () => {
    const table = FAILED_CLASS_GUIDE.sections.find((s) => s.table)!.table!;
    expect(table.rows.map((r) => r[2])).toEqual(["88%", "75%", "63%"]);
    expect(words(FAILED_CLASS_GUIDE)).toContain("67% is only an example");
  });
  it("names both parts of an appeal and links the two grade guides to each other", () => {
    expect(words(PROGRESS_APPEAL_GUIDE)).toContain("why you didn't meet the standard, and what has changed");
    expect(words(PROGRESS_APPEAL_GUIDE)).toContain("This is a made-up sample");
    const related = (g: (typeof QUESTION_GUIDES)[number]) => g.sections.flatMap((s) => (s.related ? [s.related.slug] : []));
    expect(related(PROGRESS_APPEAL_GUIDE)).toEqual([FAILED_CLASS_GUIDE.slug]);
    expect(related(FAILED_CLASS_GUIDE)).toEqual([PROGRESS_APPEAL_GUIDE.slug]);
  });
  it("keeps the nursing answer tied to the interim list", () => {
    expect(NURSING_GUIDE.answer).toMatch(/^For now.*interim list.*\$50,000 a year instead of \$20,500.*could change/);
    expect(words(NURSING_GUIDE)).toContain("$37,500");
  });
  it("pays nothing below half time and keeps the Parent PLUS limits", () => {
    expect(words(HALF_TIME_GUIDE)).toContain("so it pays $0");
    expect(words(PARENT_PLUS_GUIDE)).toMatch(/\$20,000 a year.*\$65,000 in total/);
  });
});
