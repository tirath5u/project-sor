import { expect, it } from "vitest";
import { scrub } from "./private-input";
import { cases, check } from "../../../scripts/ask-cases";
import { composeAnswer } from "./compose";
import { exceptionAnswer, keepStatedFacts, Reading } from "./read-question";

const terms = (...credits: number[]) => credits.map((c) => ({ credits: c }));
const graduate = { level: "graduate" }, professional = { level: "professional" };
it("matches the calculator in the summer example", () => {
  const pct = (summer?: number) => composeAnswer(Reading.parse({ ...graduate, terms: terms(6, 6), fullTimePerTerm: 12, ...(summer ? { summer: { credits: summer, fullTime: 12 } } : {}), topics: [], wantsEstimate: true })).answer;
  expect(pct()).toContain("50%");
  expect(pct(12)).toContain("67%");
  expect(pct(6)).toContain("50%");
});

it.each([
  ["Part time MSW", { ...graduate, terms: terms(6, 6), fullTimePerTerm: 12 }],
  ["part time MBA", { ...graduate, terms: terms(3, 3), fullTimePerTerm: 9 }],
  ["BSN student", { level: "undergraduate", dependency: "independent", year: "thirdOrHigher", terms: terms(8, 8), fullTimePerTerm: 12 }],
  ["PhD student, 1", { ...graduate, terms: terms(1, 1), fullTimePerTerm: 1 }],
  ["3L law", { ...professional, terms: terms(10, 14), fullTimePerTerm: 12 }],
  ["first year law", { ...professional, terms: terms(9, 9), fullTimePerTerm: 12 }],
  ["I'm a dependent sophomore", { level: "undergraduate", dependency: "dependent", year: "second", terms: terms(12, 9) }],
])("gives the expected amount: %s", (start, facts) => {
  const item = cases.find((c) => c.say[0]!.startsWith(start))!;
  expect(check(composeAnswer(Reading.parse({ ...facts, topics: [], wantsEstimate: true })).answer, item)).toEqual([]);
});

const answerTo = (form: object) => composeAnswer(Reading.parse({ topics: [], wantsEstimate: true, ...form })).answer;
const freshman = { level: "undergraduate", year: "first", dependency: "dependent", fullTimePerTerm: 12 };

it("subtracts what was already paid, as in ED FAQ question 17", () => {
  const none = answerTo({ ...freshman, terms: terms(6, 6), alreadyPaid: 2750 });
  expect(none).toContain("$0 is left for the rest of the year");
  expect(none).not.toContain("nothing has been paid yet");
  expect(answerTo({ ...freshman, terms: terms(9, 9), alreadyPaid: 2000 })).toContain("up to $2,125");
  expect(answerTo({ ...freshman, terms: terms(6, 6), alreadyPaid: 3000 })).toContain("does not have to be recalculated");
});

it("reads a yearly full-time number and applies the lifetime balance before the percentage", () => {
  const senior = { level: "undergraduate", year: "thirdOrHigher", dependency: "independent", terms: terms(6, 6), summer: { credits: 12 }, notSubsidized: true };
  for (const fullTime of [{ fullTimePerYear: 36 }, { fullTimePerTerm: 36 }]) {
    const answer = answerTo({ ...senior, ...fullTime, lifetimeLeft: 4000 });
    expect(answer).toContain("$2,680 in total");
    expect(answer).toContain("67%");
    expect(answer).not.toContain("Subsidized and");
  }
  // A balance above the annual limit changes nothing.
  expect(answerTo({ ...senior, fullTimePerYear: 36, lifetimeLeft: 20000 })).toContain("$8,375 Unsubsidized");
});

it("estimates a one-term loan for a transfer student and states the assumption", () => {
  const answer = answerTo({ ...freshman, year: "second", terms: terms(9), singleTermLoan: true, topics: ["transferOrProgramChange"] });
  expect(answer).toContain("$1,688 Subsidized and $750 Unsubsidized");
  expect(answer).toContain("no federal loans from another school");
  expect(answer).not.toContain("can't give you a dependable number");
});

it("gives both Grad PLUS methods when the budget and exception are known", () => {
  const answer = answerTo({ ...graduate, terms: terms(6, 9), fullTimePerTerm: 9, costOfAttendance: 29000, otherAid: 2000, interimException: true, topics: ["gradPlus", "interimException"] });
  for (const amount of ["$17,015", "$8,288", "$5,395"]) expect(answer).toContain(amount);
});

it("asks instead of treating one stated term as the whole year", () => {
  const facts = { ...freshman, terms: terms(6), topics: [], wantsEstimate: true };
  const text = "dependent freshman, 6 in spring, 12 is full time";
  expect(keepStatedFacts(Reading.parse(facts), text).terms).toBeUndefined();
  expect(keepStatedFacts(Reading.parse({ ...facts, singleTermLoan: true }), text).terms).toHaveLength(1);
  expect(keepStatedFacts(Reading.parse({ ...facts, distribution: "equal" }), "how does it split by term").distribution).toBeUndefined();
});

it("counts credits stated for every term once per term", () => {
  const facts = { ...graduate, terms: terms(6), fullTimePerTerm: 9, topics: [], wantsEstimate: true };
  const read = (text: string, form: object = facts) => keepStatedFacts(Reading.parse(form), text).terms?.map((t) => t.credits);
  expect(read("im in a masters program doing 2 classes a semester (6 credits) and my school says 9 is full time")).toEqual([6, 6]);
  expect(read("PhD student, 1 dissertation credit each semester and my school says 1 is full time", { ...facts, terms: terms(1), fullTimePerTerm: 1 })).toEqual([1, 1]);
  expect(read("masters, one class a semester, 3 credits, 9 is full time", { ...facts, terms: terms(3) })).toEqual([3, 3]);
  expect(read("grad, 6 credits each quarter, 9 is full time, 3 quarters", { ...facts, numberOfTerms: 3 })).toEqual([6, 6, 6]);
  // The full-time number is per term here, but the credits are for one term only.
  expect(read("grad, 6 credits in spring, 9 is full time each semester")).toBeUndefined();
  expect(read("grad, taking 6, 9 credits a semester is full time")).toBeUndefined();
  expect(read("one semester loan, 6 credits a semester, 9 full time", { ...facts, singleTermLoan: true })).toEqual([6]);
});

it("adds the student's own amounts when they ask why their loan is smaller", () => {
  const senior = { level: "undergraduate", year: "thirdOrHigher", dependency: "dependent", fullTimePerTerm: 12, terms: terms(6, 6), topics: ["whyReduced"], wantsEstimate: false };
  expect(check(answerTo(senior), cases[0]!)).toEqual([]);
  expect(answerTo({ topics: ["whyReduced"], wantsEstimate: false })).not.toContain("Estimated limit");
});

it.each([
  ["overview", "tell me everything you know about SOR"],
  ["pell", "Is my Pell Grant cut because of this too?"],
  ["pell", "How much Pell will I get at 6 credits?"],
  ["fullTimeOneTerm", "Can I get the full loan if I'm full time only in the fall?"],
  ["fullTimeOneTerm", "If I go full time in fall but only take one class in spring, does my fall loan stay the same?"],
  ["distribution", "why is my spring loan smaller than fall"],
])("has a reviewed %s answer for: %s", (topic, say) => {
  expect(check(answerTo({ topics: [topic], wantsEstimate: false }), cases.find((c) => c.say[0] === say)!)).toEqual([]);
});

it("uses calculator amounts in the overview and one-full-term examples", () => {
  expect(answerTo({ ...graduate, terms: terms(6, 6), fullTimePerTerm: 9 })).toContain("$13,735");
  const year = (...credits: number[]) => answerTo({ ...freshman, terms: terms(...credits) });
  expect(year(12, 6)).toContain("75%");
  expect(year(15, 9)).toContain("no reduction");
});

it("says first that nothing is paid when every term is below half time", () => {
  const senior = { level: "undergraduate", year: "thirdOrHigher", dependency: "independent", fullTimePerTerm: 12 };
  const both = answerTo({ ...senior, terms: terms(3, 3) });
  expect(both).toContain("Your loan payment would be $0, because both terms are below half time.");
  expect(both.indexOf("would be $0")).toBeLessThan(both.indexOf("Estimated limit"));
  expect(answerTo({ ...senior, terms: terms(3), singleTermLoan: true })).toContain("because this term is below half time");
  expect(answerTo({ ...senior, terms: terms(3, 3), alreadyPaid: 500 })).not.toContain("That leaves up to");
  expect(answerTo({ ...senior, terms: terms(3, 3), alreadyPaid: 500 })).toContain("You said $500 was already paid.");
  expect(answerTo({ ...senior, terms: terms(6, 3) })).not.toContain("Your loan payment would be $0");
});

it("notes half time when the full-time number is unknown", () => {
  const three = answerTo({ ...graduate, terms: terms(3, 3), fullTimeUnknown: true });
  expect(three).toContain("6 credits: $10,250 Unsubsidized (50%)\n");
  expect(three).toContain("9 credits: $6,765 Unsubsidized (33%), but it pays $0 because you would be below half time");
  expect(answerTo({ ...graduate, terms: terms(9, 3), fullTimeUnknown: true })).toContain("(67%), but a term below half time pays $0");
  expect(answerTo({ ...graduate, terms: terms(6, 6), fullTimeUnknown: true })).not.toContain("half time");
});

it("does not blame half time when other aid covers the cost of attendance", () => {
  const answer = answerTo({ ...graduate, terms: terms(6, 6), fullTimePerTerm: 9, costOfAttendance: 10000, otherAid: 10000 });
  expect(answer).toContain("Your other aid already covers your cost of attendance");
  expect(answer).not.toContain("half time");
});

it("three terms are numbered, so a winter quarter is never called Spring", () => {
  const facts = { topics: [], wantsEstimate: true, level: "graduate" as const, fullTimePerTerm: 6, interimException: false };
  const three = composeAnswer({ ...facts, terms: [{ credits: 3 }, { credits: 3 }, { credits: 3 }] }).answer;
  expect(three).toContain("- Term 1: $3,417 Unsubsidized\n- Term 2: $3,417 Unsubsidized\n- Term 3: $3,416 Unsubsidized");
  expect(three).not.toMatch(/Fall|Spring/);
  const withSummer = composeAnswer({ ...facts, terms: [{ credits: 3 }, { credits: 3 }, { credits: 3 }], summer: { credits: 3 } }).answer;
  expect(withSummer).toMatch(/- Term 3: .*\n- Summer/);
  const two = composeAnswer({ ...facts, terms: [{ credits: 3 }, { credits: 3 }] }).answer;
  expect(two).toMatch(/- Fall: .*\n- Spring: /);
});

it("a question about a 2025-26 summer gets the start date first", () => {
  const answer = composeAnswer(Reading.parse({ topics: ["startDate"], wantsEstimate: false })).answer;
  expect(answer).toContain("2025-26 loan period that began before that date are not reduced");
  expect(answer).toContain("A summer term can belong to either year");
});

const kept = (form: object, text: string, exception?: boolean) => keepStatedFacts(Reading.parse({ topics: [], wantsEstimate: true, ...form }), text, "", exception);

it("never treats credits for the whole year as credits for each term", () => {
  const text = "I have 12 credits a year in grad school, full time is 18 a year";
  const facts = kept({ level: "graduate", terms: terms(12, 12), fullTimePerYear: 18 }, text);
  expect(facts.terms).toBeUndefined();
  expect(check(composeAnswer(facts).answer, cases.find((c) => c.say[0] === text)!)).toEqual([]);
  // Once the student gives each term, the year is right.
  const next = composeAnswer(kept({ level: "graduate", terms: terms(6, 6), fullTimePerYear: 18 }, text + "\n6 and 6")).answer;
  expect(next).toContain("$13,735");
  expect(kept({ level: "graduate", terms: terms(9, 9), fullTimePerTerm: 9 }, "grad, 9 credits each semester, 18 credits a year is full time").terms).toHaveLength(2);
});

it("reads fall and spring credits the form missed, and only when they are clear", () => {
  const say = "I am a dependent sophomore taking 10 credits this fall and 12 next spring";
  const facts = kept({ level: "undergraduate", year: "second", dependency: "dependent" }, say);
  expect(check(composeAnswer(facts).answer, cases.find((c) => c.say[0] === say)!)).toEqual([]);
  for (const text of ["full time is 12 credits in fall and 12 in spring", "I got $2,000 in fall and 3 in spring", "12 in fall, dropped to 6, 9 in spring", "6 in spring", "9 in fall, 12 in fall, 6 in spring"]) {
    expect(kept({ level: "graduate" }, text).terms, text).toBeUndefined();
  }
});

it("does not turn a late-start class into a nonstandard calendar", () => {
  const say = "If I add a late start class in October will my loan go up?";
  const facts = kept({ topics: ["midYearChange"], calendar: "unequalTerms" }, say);
  expect(check(composeAnswer(facts).answer, cases.find((c) => c.say[0] === say)!)).toEqual([]);
  expect(kept({ calendar: "unequalTerms" }, "Our nonstandard terms are 6 weeks long. Reduced?").calendar).toBe("unequalTerms");
});

it("remembers the answer to the exception question later in the chat", () => {
  const question = "Next question: were you enrolled in this program on June 30, 2026, with a Direct Loan for it before July 1, 2026?";
  const chat = (reply: string) => [{ role: "user", content: "Grad" }, { role: "assistant", content: question }, { role: "user", content: reply }, { role: "assistant", content: "ok" }, { role: "user", content: "my cost of attendance is $18,000" }];
  expect(exceptionAnswer(chat("no"))).toBe(false);
  expect(exceptionAnswer(chat("Yes."))).toBe(true);
  expect(exceptionAnswer(chat("no, I meant 9 credits"))).toBeUndefined();
  const answer = composeAnswer(kept({ level: "graduate", terms: terms(6, 6), fullTimePerTerm: 9 }, "Grad 6 credits each semester, 9 is full time", false)).answer;
  expect(answer).not.toContain("Next question");
});

it("does not read loans already borrowed as money left to borrow", () => {
  expect(kept({ lifetimeLeft: 10000 }, "I have $10,000 in loans already, can I borrow more?").lifetimeLeft).toBeUndefined();
  expect(kept({ lifetimeLeft: 4000 }, "I only have $4,000 left under my lifetime limit").lifetimeLeft).toBe(4000);
});

it("answers a program change without the full exception text, and calls summer Summer", () => {
  const change = answerTo({ topics: ["interimException", "transferOrProgramChange"], wantsEstimate: false });
  expect(change).toContain("generally ends it");
  expect(change).not.toContain("needs both of these");
  expect(answerTo({ ...freshman, terms: terms(6, 6), summer: { credits: 6 } })).toContain("- Summer: ");
});

it.each([
  "my number is 123 45 6789", "number A1234567", "id 12345678", "call 555-010-1234", "(555) 010-1234", "555 010 1234", "card 4111 1111 1111 1111",
  "I live at 12 Example Street", "born 01/02/2003", "my birthday is March 4, 2003", "I'm Test Person, a grad student", "I go to Example University", "University of Example", "Example State", "see https://example.com/me",
])("takes personal details out before the AI service sees them: %s", (text) => {
  expect(scrub(text)).toMatch(/\[(?:removed|school)\]/);
  expect(scrub(text)).not.toMatch(/6789|1234567|12345678|1234|1111|Example|2003|Test Person/);
});

it("keeps every loan fact in every test question", () => {
  for (const { say } of cases) for (const text of say) expect(scrub(text)).toBe(text);
  for (const text of ["9-9-12 credits", "$1,250 paid 8/25", "COA $120,000, enrolled June 30, 2026", "I'm Independent, 6 and 6"]) expect(scrub(text)).toBe(text);
});

it("does not subtract loans from earlier years", () => {
  expect(kept({ alreadyPaid: 120000 }, "I have $120,000 in grad loans already, can I borrow more?").alreadyPaid).toBeUndefined();
  expect(kept({ alreadyPaid: 13000 }, "i got 13k last yr n this yr only 9k why??").alreadyPaid).toBeUndefined();
  expect(kept({ alreadyPaid: 2000 }, "I already got $2,000 in loans in fall").alreadyPaid).toBe(2000);
  expect(kept({ alreadyPaid: 2750 }, "they already paid $2,750 of my loan this year").alreadyPaid).toBe(2750);
});

it("live round 4: the student's own percentage, facts in Spanish, and which loans are reduced", async () => {
  const chat = "grad student, 6 credits fall and 6 spring, 9 is full time. how much can i borrow\nwhat if I take 9 in spring instead?\nwhy is it 83% and not half?";
  const own = composeAnswer(keepStatedFacts(Reading.parse({ topics: ["rounding"], wantsEstimate: false, level: "graduate", terms: terms(6, 9), fullTimePerTerm: 9 }), chat)).answer;
  expect(own).toContain("15 credits for the year and full time is 18. That is 83%");
  expect(own).not.toContain("66.67%");
  // Without their credits, the general answer stays.
  expect(keepStatedFacts(Reading.parse({ topics: ["rounding"], wantsEstimate: false }), "why is it 67% and not 66%?").topics).toEqual(["rounding"]);

  const es = "soy estudiante de primer año, dependiente, tomo 9 creditos en otoño y 9 en primavera, tiempo completo es 12. cuanto puedo pedir prestado?";
  const answer = composeAnswer(keepStatedFacts(Reading.parse({ topics: [], wantsEstimate: true, level: "undergraduate", year: "first", dependency: "dependent", terms: terms(9, 9), fullTimePerTerm: 12 }), es)).answer;
  expect(answer).toContain("$2,625 Subsidized and $1,500 Unsubsidized");
  const ind = "estudiante de segundo año, independiente, 6 créditos cada semestre";
  expect(keepStatedFacts(Reading.parse({ topics: [], wantsEstimate: true, year: "second", dependency: "independent" }), ind)).toMatchObject({ year: "second", dependency: "independent" });
  expect(keepStatedFacts(Reading.parse({ topics: [], wantsEstimate: true, dependency: "dependent" }), ind).dependency).toBeUndefined();

  const { pickTopic } = await import("./plain-topics");
  expect(pickTopic("does taking fewer classes change my subsidized loan or just the unsubsidized one")).toBe("whichLoans");
  expect(pickTopic("is parent plus reduced")).toBe("parentPlus");
});

it("backup: more wordings reach a reviewed answer, and a dependent first year is an undergraduate", async () => {
  const { pickTopic } = await import("./plain-topics");
  const { readPlainly } = await import("./plain-reader");
  for (const [q, topic] of [
    ["when did this start", "startDate"], ["does this affect loans i already have", "startDate"],
    ["does repeating a class count toward my credits", "repeatedClass"], ["do audited classes count", "auditedClass"], ["does winter session count", "winterSession"], ["both me and my wife are in grad school do we get separate limits", "separatePeople"], ["im repeating a class i failed, do the credits count", "repeatedClass"],
    ["i got all Fs because i stopped going, do i have to give loan money back", "stoppedGoing"], ["i stopped going to one class and failed it", "failedClass"], ["does a co-op or internship count as full time", "creditsThatCount"],
    ["will my loan go back up if i take more classes later", "midYearChange"], ["who do i call about this", "checkMySchool"],
    ["can i take summer classes to get my full loan", "summer"], ["what counts as full time", "fullTimeDefinition"],
  ] as const) expect([q, pickTopic(q)]).toEqual([q, topic]);
  const amount = (q: string) => { const r = readPlainly([q]); return r && composeAnswer(keepStatedFacts(r, q)).answer; };
  expect(amount("first year dependent, 6 credits fall and 6 credits spring, full time is 12")).toContain("dependent undergraduate, first year");
  expect(amount("soy estudiante de primer año, dependiente, tomo 9 creditos en otoño y 9 en primavera, tiempo completo es 12. cuanto puedo pedir prestado?")).toContain("$2,625 Subsidized and $1,500 Unsubsidized");
  expect(readPlainly(["first year independent, 6 credits fall and 6 credits spring, full time is 12"])).toBeNull();
});

it("live round 5: earlier loans are flagged, and more rule questions have their own answer", async () => {
  const grad = { topics: [], wantsEstimate: true, level: "graduate", terms: terms(4, 4), fullTimePerTerm: 8 };
  const say = (facts: object, text: string) => composeAnswer(keepStatedFacts(Reading.parse(facts), text)).answer;
  const owes = say(grad, "masters student taking 4 credits each term, 8 is full time, i already owe 90000 in grad loans");
  expect(owes).toContain("you already have $90,000 in loans. The total limit for graduate students is $100,000");
  expect(owes.indexOf("Check this first")).toBeLessThan(owes.indexOf("Estimated limit"));
  // Plenty of room, money left, this year's payments, and cost are not earlier debt.
  for (const text of ["i already owe 20000 in grad loans", "i have 90000 left under my lifetime loan limit", "my cost of attendance is 90000", "i have not borrowed anything"])
    expect(say(grad, `masters student taking 4 credits each term, 8 is full time, ${text}`)).not.toContain("Check this");
  expect(say({ ...grad, interimException: true }, "masters, 4 credits each term, 8 is full time, i borrowed 90000 in loans already, i have the exception")).toContain("A total borrowing limit applies as well");
  const senior = { topics: [], wantsEstimate: true, level: "undergraduate", year: "thirdOrHigher", dependency: "dependent", terms: terms(9, 9), fullTimePerTerm: 12 };
  expect(say(senior, "dependent senior, 9 and 9, 12 is full time, i have 27,000 in loans")).toContain("The total limit for dependent undergraduates is $31,000");

  const { pickTopic } = await import("./plain-topics");
  for (const [q, topic] of [
    ["is there a way around this reduction?", "noWaiver"], ["can i appeal the reduction with my school?", "noWaiver"],
    ["what happens to the part of the loan i didnt get, can i have it next year?", "unusedAmount"], ["do i lose the money i didn't get this year", "unusedAmount"],
    ["do i have to tell the school my credits or do they figure it out", "schoolChecks"],
    ["do online students get reduced too", "whoIsCovered"], ["does this apply to grad students", "whoIsCovered"], ["is it the same for law school", "whoIsCovered"],
    ["is grad plus reduced", "gradPlus"], ["do online classes count the same?", "creditsThatCount"],
  ] as const) expect([q, pickTopic(q)]).toEqual([q, topic]);
  const { topicText } = await import("./topics");
  expect(topicText("unusedAmount")).toContain("vol8/ch6-monitoring-annual-loan-limit-progression");
});

it("live round 7: a loan total given without a verb is still checked", () => {
  const junior = { topics: [], wantsEstimate: true, level: "undergraduate", year: "thirdOrHigher", dependency: "dependent", terms: terms(9, 9), fullTimePerTerm: 12 };
  const say = (text: string) => composeAnswer(keepStatedFacts(Reading.parse(junior), text)).answer;
  expect(say("i'm a dependent junior with 25000 in loans, 9 credits each term, 12 is full time. how much more can i get")).toContain("The total limit for dependent undergraduates is $31,000");
  expect(say("dependent junior, 25,000 in student loans already, 9 credits each term, 12 is full time")).toContain("$31,000");
  for (const text of ["dependent junior with a 7500 loan limit, 9 credits each term, 12 is full time", "dependent junior with family income of 60000, 9 credits each term, 12 is full time, can i get loans", "dependent junior, 9 credits each term, 12 is full time, with tuition of 30000 how much in loans"])
    expect([text, say(text).includes("Check this")]).toEqual([text, false]);
});

it("service outage 12/26: the backup covers the questions it could not place", async () => {
  const { pickTopic } = await import("./plain-topics");
  for (const [q, topic] of [
    ["is this reduction permanent?", "futureChange"], ["how do i get the full 20500", "fullAmount"], ["what's the least credits i can take and still get a loan", "belowHalfTime"],
    ["i take 6 credits in the first 8 weeks and 6 in the second 8 weeks, am i full time?", "sessionsFullTime"],
    ["my advisor says i can take 9 credits and still be full time because im in my last semester, is that right for loans?", "fullTimeDefinition"],
    ["grad student, 6 credits fall and 9 spring, how much can i borrow and am i full time?", null], ["how many credits is full time for a loan", "fullTimeDefinition"],
  ] as const) expect([q, pickTopic(q)]).toEqual([q, topic]);
});

it("live round 9: a lower offer, family income, and a stated full-time number", async () => {
  const { pickTopic } = await import("./plain-topics");
  for (const [q, topic] of [
    ["why did my school offer me less than your number", "lowerOffer"], ["my parents make too much money, does that lower my loan?", "familyIncome"],
    ["i failed a class does that shrink my loan", "failedClass"], ["does my parent plus loan depend on income", "parentPlus"],
  ] as const) expect([q, pickTopic(q)]).toEqual([q, topic]);
  const nursing = Reading.parse({ topics: ["fullTimeDefinition"], wantsEstimate: true, level: "graduate", terms: terms(5, 5), summer: { credits: 5, fullTime: 6 }, fullTimePerTerm: 9 });
  const first = "im a nursing masters student, 5 credits fall 5 spring 5 summer, full time is 9";
  const answer = (last: string) => composeAnswer(keepStatedFacts(nursing, first + "\n" + last)).answer;
  expect(answer("my school says full time in summer is 6")).toMatch(/^Based on/);
  expect(answer("my school says full time in summer is 6")).toContain("$12,915");
  expect(answer("my school says full time in summer is 6, who decides that?")).toContain("Your school sets the number of credits");
});

it("live round 9: one dissertation credit the school calls full time", () => {
  const form = Reading.parse({ topics: [], wantsEstimate: true, level: "graduate", terms: [{ credits: 1 }], singleTermLoan: true });
  expect(keepStatedFacts(form, "phd candidate doing dissertation, 1 credit, school says im full time, only enrolled this fall").fullTimePerTerm).toBe(1);
  for (const q of ["phd, 1 credit, school says im not full time", "phd, 6 credits, my school says 9 is full time", "phd, 6 credits, does my school say that's full time?"])
    expect([q, keepStatedFacts(form, q).fullTimePerTerm]).toEqual([q, undefined]);
});

it("does not add a second term for a student in their last one", () => {
  const read = (text: string, form: object) => keepStatedFacts(Reading.parse({ topics: [], wantsEstimate: true, ...form }), text);
  const senior = { level: "undergraduate", year: "thirdOrHigher", dependency: "independent" };
  for (const text of ["im a senior graduating in december, taking 6 credits, how much can i borrow\nindependent", "senior, independent, one semester left, 6 credits", "independent senior and this is my last semester, 6 credits"])
    for (const t of [terms(6), terms(6, 6)]) expect([text, composeAnswer(read(text, { ...senior, terms: t })).answer.includes("$3,125")]).toEqual([text, true]);
  const grad = read("grad student graduating in december, 6 credits, 9 is full time", { ...graduate, terms: terms(6, 6), fullTimePerTerm: 9 });
  expect(composeAnswer(grad).answer).toContain("one-term loan");
  const wrongTopic = read("grad student graduating in december, 6 credits, full time is 9, how much", { ...graduate, terms: terms(6), fullTimePerTerm: 9, topics: ["remainingPeriod"], wantsEstimate: false });
  expect(composeAnswer(wrongTopic).answer).toContain("$6,868");
  const summer = read("can i borrow for summer only, 3 credits, grad, summer full time is 6", { ...graduate, summer: { credits: 3, fullTime: 6 }, topics: ["singleTerm"], wantsEstimate: false });
  expect(composeAnswer(summer).answer).toContain("$5,125");
  const all = read("grad, 6 in fall, 6 in spring, 3 in summer, 9 is full time", { ...graduate, terms: terms(6, 6), summer: { credits: 3 }, fullTimePerTerm: 9 });
  expect(all.summer).toBeTruthy();
  for (const text of ["independent senior graduating in may, 6 credits each term", "graduate student this fall, 6 credits each term, senior independent", "independent senior, my last semester i failed a class, 6 credits each term", "independent senior, 6 in fall and 6 in spring, graduating after spring semester"])
    expect([text, read(text, { ...senior, terms: terms(6, 6) }).topics]).toEqual([text, []]);
});
it("says how many more credits reach the full amount", () => {
  expect(answerTo({ ...graduate, terms: terms(6, 6), fullTimePerTerm: 9, topics: ["fullAmount"] })).toMatch(/^You need 6 more credits this year/);
  expect(answerTo({ ...graduate, terms: terms(9, 9), fullTimePerTerm: 9, topics: ["fullAmount"] })).not.toContain("You need");
});
