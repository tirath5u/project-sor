import { describe, expect, it } from "vitest";
import { XMLValidator, XMLParser } from "fast-xml-parser";
import { CHANGES } from "@/data/changes";
import { buildChangesRss } from "./rss";

describe("buildChangesRss", () => {
  it("is well-formed XML with one item per entry", () => {
    const xml = buildChangesRss();
    expect(XMLValidator.validate(xml)).toBe(true);
    const doc = new XMLParser().parse(xml);
    const items = doc.rss.channel.item;
    expect(Array.isArray(items) ? items.length : 1).toBe(CHANGES.length);
  });
});
