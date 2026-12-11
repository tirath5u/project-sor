import { describe, expect, it } from "vitest";
import raw from "@/data/updates.json";
import { UPDATES, filterUpdatesByTag, parseTagParam, splitWhatsNew, validateUpdates } from "./updates";

const base = {
  id: "a",
  date: "2026-12-01",
  sourceType: "Electronic Announcement",
  title: "T",
  url: "https://example.gov/a",
  sourceLabel: "L",
  whatChanged: "One. Two.",
  whatItMeans: "M.",
  whoItAffects: ["Aid office"],
  affectsCalculator: "no",
  tags: ["COD"],
  unclear: [],
  relatedLinks: [],
};
const file = (entries: unknown[]) => ({ lastChecked: "2026-12-09", entries });

describe("updates data", () => {
  it("shipped JSON validates with zero errors", () => {
    expect(validateUpdates(raw)).toEqual([]);
    expect(UPDATES.length).toBe(raw.entries.length);
  });

  it("sorts newest first", () => {
    for (let i = 1; i < UPDATES.length; i++) {
      expect(UPDATES[i - 1].date >= UPDATES[i].date).toBe(true);
    }
    expect(UPDATES[0].date).toBe(raw.entries.map((e) => e.date).sort().reverse()[0]);
  });

  it("filters by tag", () => {
    const pell = filterUpdatesByTag(UPDATES, "Pell");
    expect(pell.length).toBeGreaterThan(0);
    expect(pell.every((e) => e.tags.includes("Pell"))).toBe(true);
    expect(filterUpdatesByTag(UPDATES, null)).toEqual(UPDATES);
  });

  it("parses tag params", () => {
    expect(parseTagParam("cod")).toBe("COD");
    expect(parseTagParam("COD")).toBe("COD");
    expect(parseTagParam("1098-t")).toBe("1098-T");
    expect(parseTagParam("bogus")).toBeNull();
    expect(parseTagParam(undefined)).toBeNull();
  });

  it("accepts a valid fixture", () => {
    expect(validateUpdates(file([base]))).toEqual([]);
  });

  it("rejects duplicate ids", () => {
    expect(validateUpdates(file([base, base])).some((e) => e.includes("duplicate id"))).toBe(true);
  });

  it("rejects a non-https url", () => {
    expect(validateUpdates(file([{ ...base, url: "http://x.gov" }])).length).toBeGreaterThan(0);
    const rl = { ...base, relatedLinks: [{ label: "x", url: "ftp://x" }] };
    expect(validateUpdates(file([rl])).length).toBeGreaterThan(0);
  });

  it("rejects a bad date", () => {
    expect(validateUpdates(file([{ ...base, date: "2026-02-30" }])).length).toBeGreaterThan(0);
    expect(validateUpdates(file([{ ...base, date: "12/01/2026" }])).length).toBeGreaterThan(0);
  });

  it("rejects an em dash or en dash", () => {
    expect(validateUpdates(file([{ ...base, title: "A \u2014 B" }])).length).toBeGreaterThan(0);
    expect(validateUpdates(file([{ ...base, unclear: ["2026\u201327"] }])).length).toBeGreaterThan(0);
  });

  it("rejects an unknown tag", () => {
    expect(validateUpdates(file([{ ...base, tags: ["Bogus"] }])).some((e) => e.includes("unknown tag"))).toBe(true);
  });

  it("rejects a too-long whatChanged", () => {
    expect(validateUpdates(file([{ ...base, whatChanged: "A. B. C. D. E." }])).length).toBeGreaterThan(0);
  });

  it("splits What's new from earlier updates", () => {
    const mk = (id: string, date: string) => ({ ...base, id, date }) as never;
    const list = [mk("a", "2026-12-10"), mk("b", "2026-12-02"), mk("c", "2026-11-20"), mk("d", "2026-10-01")];
    const r = splitWhatsNew(list, "2026-12-11");
    expect(r.whatsNew.map((e) => e.id)).toEqual(["a", "b", "c"]);
    expect(r.earlier.map((e) => e.id)).toEqual(["d"]);
    // A quiet stretch still shows the newest three.
    const quiet = splitWhatsNew(list, "2027-03-01");
    expect(quiet.whatsNew.length).toBe(3);
    expect(splitWhatsNew([], "2026-12-11")).toEqual({ whatsNew: [], earlier: [] });
    const all = splitWhatsNew(UPDATES, "2026-12-11");
    expect([...all.whatsNew, ...all.earlier]).toEqual(UPDATES);
  });
});
