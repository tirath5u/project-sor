import { describe, expect, it } from "vitest";
import { XMLValidator, XMLParser } from "fast-xml-parser";
import { buildUpdatesRss } from "./rss";
import { UPDATES } from "./updates";
import type { UpdateEntry } from "./types";

const items = (xml: string) => {
  const it = new XMLParser({ ignoreAttributes: false }).parse(xml).rss.channel.item;
  return Array.isArray(it) ? it : it ? [it] : [];
};

describe("buildUpdatesRss", () => {
  it("is well-formed XML with one item per entry", () => {
    const xml = buildUpdatesRss();
    expect(XMLValidator.validate(xml)).toBe(true);
    expect(items(xml).length).toBe(UPDATES.length);
    expect(xml).toContain('href="https://sor.myproduct.life/updates.xml" rel="self"');
  });

  it("uses guid format and valid pubDates", () => {
    for (const [i, item] of items(buildUpdatesRss()).entries()) {
      expect(item.guid["#text"]).toBe(`https://sor.myproduct.life/updates#${UPDATES[i].id}`);
      expect(item.guid["@_isPermaLink"]).toBe("false");
      expect(Number.isNaN(Date.parse(item.pubDate))).toBe(false);
      expect(item.link).toBe(UPDATES[i].url);
    }
  });

  it("escapes special characters", () => {
    const e: UpdateEntry = { ...UPDATES[0], title: `A & B <c> "d"`, unclear: ["x < y"] };
    const xml = buildUpdatesRss([e]);
    expect(XMLValidator.validate(xml)).toBe(true);
    expect(xml).toContain("A &amp; B &lt;c&gt; &quot;d&quot;");
    expect(xml).toContain("Not yet clear: x &lt; y");
  });

  it("contains no em or en dashes", () => {
    expect(/[\u2013\u2014]/.test(buildUpdatesRss())).toBe(false);
  });
});
