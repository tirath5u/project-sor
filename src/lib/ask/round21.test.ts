import { expect, test } from "vitest";
import { composeAnswer } from "./compose";
import { keepStatedFacts, Reading } from "./read-question";
import { pickTopic } from "./plain-topics";

const answer = (words: string, change: object) => composeAnswer(keepStatedFacts(Reading.parse({ topics: [], wantsEstimate: true, ...change }), words)).answer;
const more = "im taking 18 credits both semesters do i get more";
const phd = "phd student, 1 credit of dissertation each term but school says im full time";

test("more than full time does not raise the limit", () => {
  const terms = [{ credits: 18 }, { credits: 18 }];
  for (const change of [{ terms }, { terms, topics: ["fullAmount"] }, { terms, topics: ["yearNotSemester"], wantsEstimate: false }]) {
    const reply = answer(more, change);
    expect(reply).toMatch(/^No\. Taking more than full time/);
    expect(reply).not.toContain("one more thing");
  }
  // A lighter term, or a grad student with an unknown full-time number, is a different question.
  expect(answer("15 credits in fall and 6 in spring, do i get more", { terms: [{ credits: 15 }, { credits: 6 }] })).not.toContain("Taking more than full time");
  expect(answer("grad student, 15 credits each semester, do i get more", { level: "graduate", terms: [{ credits: 15 }, { credits: 15 }] })).not.toContain("Taking more than full time");
});

test("dissertation credits the school calls full time", () => {
  const terms = [{ credits: 1 }, { credits: 1 }];
  for (const change of [{ level: "graduate", terms }, { level: "graduate", terms, topics: ["fullTimeDefinition"] }]) {
    const reply = answer(phd, change);
    expect(reply).toContain("Your school decides what counts as full time in a graduate program");
    expect(reply).not.toContain("one more thing");
  }
  expect(answer("phd student, 3 dissertation credits each term, full time is 9", { level: "graduate", terms: [{ credits: 3 }, { credits: 3 }], fullTimePerTerm: 9 })).not.toContain("Your school decides what counts");
});

test("the backup reader knows both", () => {
  expect(pickTopic(more)).toBe("moreThanFullTime");
  expect(pickTopic(phd)).toBe("countedFullTime");
});
