import { expect, test } from "vitest";
import { composeAnswer } from "./compose";
import { keepStatedFacts, Reading } from "./read-question";

const answer = (words: string, change: object) => composeAnswer(keepStatedFacts(Reading.parse({ topics: [], wantsEstimate: true, level: "undergraduate", year: "second", dependency: "dependent", ...change }), words)).answer;
const eight = { credits: 8 };

test("the same credits each quarter means three quarters, not a fall and a spring", () => {
  for (const change of [{ terms: [eight, eight] }, { terms: [eight, eight, eight] }, { terms: [eight] }]) {
    const reply = answer("quarters, 8 credits each quarter, dependent sophomore", change);
    expect(reply, JSON.stringify(change)).toContain("Estimated limit for the year: $3,015 Subsidized and $1,340 Unsubsidized");
    expect(reply).toContain("full time is 36");
    expect(reply).toContain("- Term 3: $1,005 Subsidized");
    expect(reply).not.toContain("- Spring");
  }
  expect(answer("8 credits each semester, dependent sophomore", { terms: [eight, eight] })).toContain("- Spring");
  expect(answer("8 credits in both quarters, dependent sophomore", { terms: [eight, eight] })).not.toContain("Term 3");
  expect(answer("8 credits each term, i am three-quarter time, dependent sophomore", { terms: [eight, eight] })).not.toContain("Term 3");
});

test("dropping to 5 credits explains half time first", () => {
  const facts = { level: undefined, year: undefined, dependency: undefined, wantsEstimate: false, topics: ["midYearChange"] };
  const reply = answer("my school took my loan away because i dropped to 5 credits", facts);
  expect(reply).toMatch(/^You must be enrolled at least half time/);
  expect(reply).toContain("Adding credits can raise your limit");
  expect(answer("i dropped to 9 credits, does my loan change", facts)).not.toContain("at least half time in a term");
});

test("a scholarship and the yearly full-time number get a direct answer", () => {
  expect(answer("i got a scholarship for 5000 does that lower my loan", { topics: ["costOfAttendance"], wantsEstimate: false })).toMatch(/^Other aid, such as a scholarship or grant, lowers your loan only when/);
  expect(answer("is it 24 or 30 credits for full time", { topics: ["fullTimeDefinition"], wantsEstimate: false })).toContain("at least 24 for a fall and spring year. If your school uses 15 a term, it is 30.");
});
