import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FOOTER, HUB, NAV, SOR } from "./nav";
import { buildOfficeShareUrl } from "@/lib/share/officeShare";
import { buildSitemapXml } from "@/lib/seo/sitemap";

const menu = NAV.flatMap((e) => ("href" in e ? [e] : e.sections.flatMap((s) => s.items)));
const routes = import.meta.glob("/src/routes/**/*.tsx");
const paths = new Set(
  Object.keys(routes).map((f) => "/" + f.replace("/src/routes/", "").replace(/\.tsx$/, "").replaceAll(".", "/").replace(/\/?index$/, "")),
);

describe("shared menu", () => {
  it("keeps the agreed order on both sites", () => {
    expect(NAV.map((e) => e.label)).toEqual(["Ask Ed", "Query Reg", "Calculators", "Rules and guides", "AI and developers", "About"]);
  });
  it("uses full addresses, and every page on this site exists", () => {
    for (const { href } of [...menu, ...FOOTER.flatMap((g) => g.links)]) {
      expect(href).toMatch(/^https:\/\//);
      if (href.startsWith(SOR)) expect(paths, href).toContain(href.slice(SOR.length) || "/");
      else expect(href.startsWith(HUB) || /^https:\/\/(github|www\.linkedin)\.com\//.test(href), href).toBe(true);
    }
  });
  it("has plain hyphens only", () => {
    expect(JSON.stringify([NAV, FOOTER])).not.toMatch(/[\u2013\u2014]/);
  });
});

describe("the calculator has its own address", () => {
  it("lists both pages in the sitemap", () => {
    for (const p of ["/", "/calculator", "/ask", "/bulk"]) expect(buildSitemapXml()).toContain(`<loc>https://project-sor.lovable.app${p}</loc>`);
  });
  it("does not send new shares of the welcome page to the calculator", () => {
    expect(new URL(buildOfficeShareUrl(SOR, "/")).searchParams.get("utm_campaign")).toBe("office_share_home");
    expect(new URL(buildOfficeShareUrl(SOR, "/calculator")).searchParams.get("utm_campaign")).toBe("office_share");
  });
  it("keeps the results anchor that older links use", async () => {
    const { readFileSync } = await import("node:fs");
    expect(existsSync("src/routes/calculator.tsx")).toBe(true);
    expect(readFileSync("src/routes/calculator.tsx", "utf8")).toContain('id="results-region"');
    expect(readFileSync("src/routes/index.tsx", "utf8")).toContain("office_share");
  });
});
