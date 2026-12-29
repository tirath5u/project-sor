import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { Route } from "@/routes/api/public/v2/student-estimate";
import { composeAnswer } from "./compose";
import { NEXT_LINKS, heldCredits, holdCredits, nextFor } from "./next-links";
import { Reading } from "./read-question";
import { topicIds } from "./topics";

const read = (change: object) => Reading.parse({ topics: [], wantsEstimate: true, level: "undergraduate", year: "second", dependency: "dependent", terms: [{ credits: 9 }, { credits: 6 }], fullTimePerTerm: 12, ...change });
type Shown = { reducedSub: number; reducedUnsub: number; fullTimeYearCredits: number };
const run = (change: object) => {
  const reading = read(change);
  const estimate = (composeAnswer(reading).tools[0]?.result as { estimate?: Shown } | undefined)?.estimate;
  return { estimate, next: nextFor(reading.topics, reading, estimate) };
};
type Post = (x: { request: Request }) => Promise<Response>;
const post = (Route.options as unknown as { server: { handlers: { POST: Post } } }).server.handlers.POST;

test("every link opens a page that exists", () => {
  for (const { to } of Object.values(NEXT_LINKS)) {
    const file = to === "/examples" ? "examples.index" : to === "/student" ? "student/index" : to.startsWith("/guides/") ? to.slice(1).replace("/", ".") : to.slice(1);
    expect(existsSync(`src/routes/${file}.tsx`), to).toBe(true);
  }
});

test("the estimate page opens on the student's own credits and shows the same yearly amounts as Ed", async () => {
  for (const change of [
    {}, { year: "first", dependency: "independent" }, { year: "thirdOrHigher", terms: [{ credits: 12 }, { credits: 7 }] },
    { terms: [{ credits: 12 }, { credits: 3 }] }, { fullTimePerTerm: undefined }, { fullTimePerTerm: undefined, fullTimePerYear: 30 },
    { level: "graduate", year: undefined, dependency: undefined, fullTimePerTerm: 9 }, { level: "professional", year: undefined, dependency: undefined, fullTimePerTerm: 9 },
  ]) {
    const { estimate, next } = run(change);
    expect(next.links[0], JSON.stringify(change)).toBe("sameCredits");
    const c = next.credits!;
    const response = await post({ request: new Request("https://sor.myproduct.life/api/public/v2/student-estimate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
      awardYear: "2026-27", programLevel: c.programLevel, gradeLevel: c.gradeLevel, dependency: c.dependency,
      fallCredits: Number(c.fallCredits), springCredits: Number(c.springCredits), fullTimeCreditsPerTerm: Number(c.fullTimeCreditsPerTerm),
    }) }) });
    const page = (await response.json()).estimate;
    expect([page.estimatedAnnualSub, page.estimatedAnnualUnsub], JSON.stringify(change)).toEqual([estimate!.reducedSub, estimate!.reducedUnsub]);
  }
});

test("a case the simple page cannot show goes to the page with school numbers", () => {
  for (const change of [{ summer: { credits: 6 } }, { alreadyPaid: 1000 }, { costOfAttendance: 9000 }, { terms: [{ credits: 8 }, { credits: 8 }, { credits: 8 }] }, { terms: [{ credits: 9, fullTime: 12 }, { credits: 9, fullTime: 15 }] }]) {
    const { next } = run(change);
    expect(next.links[0], JSON.stringify(change)).toBe("schoolNumbers");
    expect(next.credits).toBeUndefined();
  }
});

test("every topic gets two links at most, and other subjects get none", () => {
  for (const id of topicIds) expect(nextFor([id]).links.length, id).toBeLessThanOrEqual(2);
  for (const id of ["outOfScope", "pell", "thanks", "sharedPrivacy"] as const) expect(nextFor([id]).links).toEqual([]);
  expect(nextFor(["failedClass"]).links).toEqual(["estimate", "failedClass"]);
  expect(nextFor(["clockHour"]).links).toEqual(["howItWorks"]);
  expect(nextFor([]).links).toEqual(["estimate", "examples"]);
});

test("the credits are held only until they are cleared", () => {
  const { next } = run({});
  holdCredits(next.credits);
  expect(heldCredits()).toEqual(next.credits);
  holdCredits(undefined);
  expect(heldCredits()).toBeUndefined();
});
