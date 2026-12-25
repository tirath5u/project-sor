import { expect, it, vi } from "vitest";
import { cases, check } from "../../../scripts/ask-cases";
import { handleAsk } from "./ask.server";
import { composeAnswer } from "./compose";
import { privateInput } from "./private-input";
import { couldNotRead, pickTopic } from "./plain-topics";
import { topicText } from "./topics";
import { readPlainly } from "./plain-reader";
import { exceptionAnswer, keepStatedFacts } from "./read-question";

const answer = (text: string) => { const read = readPlainly([text]); return read && composeAnswer(keepStatedFacts(read, text)).answer; };

it("never gives a wrong answer to a known question: it is right or it steps aside", () => {
  let read = 0;
  for (const c of cases) {
    const reading = readPlainly(c.say);
    if (!reading) continue;
    read++;
    const said = c.say.at(-1)!, exception = /^(?:yes|no)$/.test(said) ? said === "yes" : exceptionAnswer([]);
    const text = composeAnswer(keepStatedFacts(reading, c.say.join("\n"), undefined, exception)).answer;
    for (const has of c.has) expect(text, c.say.join(" | ")).toContain(has);
    for (const not of c.not ?? []) expect(text, c.say.join(" | ")).not.toContain(not);
  }
  expect(read).toBeGreaterThanOrEqual(40);
  expect(check).toBeTypeOf("function");
});

it("reads ordinary amount questions", () => {
  for (const [q, ...has] of [
    ["im a senior, dependent, 9 credits in the fall and 12 in spring, full time is 12. what can i borrow", "$4,840 Subsidized and $1,760"],
    ["law student, 8 credits in fall and 10 in spring, full time at my school is 12 a term. how much can i borrow in unsubsidized loans this year?", "$37,500"],
    ["I only have $9,000 left before I hit my lifetime undergrad loan cap. independent junior, 12 credits fall and 6 spring, full time is 12 each term. what is my limit this year?", "$6,750 in total"],
    ["my fall loan of $3,250 was already paid out. dependent sophomore, took 12 in fall and dropped to 9 for spring. full time is 12. how much is left for spring?", "$2,470 for the rest"],
    ["masters student on quarters: 8 credits fall, 4 winter, 8 spring. full time is 8 a quarter. how much loan?", "$17,015"],
    ["PhD student under the interim exception, 6 credits fall and 9 spring, full time is 9 a term. cost of attendance is $40,000 and I have no other aid. how much unsub and grad plus can i get?", "$17,015", "$19,078", "$16,185"],
    ["freshman dependent, only 3 credits fall then 9 spring. full time 12, half time 6. can i borrow at all and how much for the year?", "$1,750 Subsidized and $1,000", "below half time"],
    ["law student, 12 credits fall, 9 spring, 6 summer. 12 credits is full time per semester. max unsub?", "$37,500"],
    ["PhD student. I do not have the interim exception. 6 credits each term, full time is 9. How much?", "$13,735"],
  ]) for (const text of has) expect(answer(q!), q).toContain(text);
});

it("steps aside when a number or detail is unclear", () => {
  for (const q of [
    "independent junior, 9 credits fall 9 spring, full time 12, i have 45 credits total so far. how much?",
    "dependent sophomore, 12 fall 12 spring but i dropped fall. full time is 12. how much can i borrow",
    "grad student, 6 credits fall (3 of them audited) and 6 spring, full time 9, how much",
    "dependent junior 9 credits fall and 9 spring full time is 12, got $3,000 in loans last year. how much now",
    "dependent junior 9 credits fall and 9 spring full time is 12, i already borrowed $20,000. how much now",
    "grad student 6 or 9 credits in fall and 9 spring, full time 9. how much",
    "im not a grad student, im an undergrad junior, dependent, 6 credits fall 6 spring, 12 full time",
    "my wife is a grad student taking 6 credits fall and 6 spring, 9 full time. im a junior. how much can she get",
    "grad student 6 credits fall, 6 spring, full time is 9 in fall and 6 in spring. how much",
    "independent freshman 6 credits fall 6 credits spring, 24 credits a year is full time. how much?",
    "grad student, 900 clock hours, 6 credits fall and 6 spring, full time 9. how much",
    "if i withdraw in the middle of the semester do i have to pay my loan back?",
  ]) expect(readPlainly([q]), q).toBeNull();
  expect(readPlainly(["Grad student, 6 credits each semester, 9 is full time", "thanks"])).toBeNull();
});

it("answers an amount question even when the service gives nothing usable", async () => {
  const log = vi.spyOn(console, "warn").mockImplementation(() => {});
  const info = vi.spyOn(console, "info").mockImplementation(() => {});
  try {
    const ask = async (create: ReturnType<typeof vi.fn>, content = "grad student here, 6 credits fall and 6 spring, full time for us is 9 a term. how much unsubsidized loan for the year?") => {
      const request = new Request("https://example.test/api/ask", { method: "POST", headers: { "Content-Type": "application/json", "x-ask-test": "1" }, body: JSON.stringify({ messages: [{ role: "user", content }] }) });
      return (await handleAsk(request, { key: "mock-key", reserve: () => true, save: async () => {}, create: () => ({ create }) } as unknown as Parameters<typeof handleAsk>[1])).json();
    };
    const cut = { stop_reason: "max_tokens", usage: { input_tokens: 5, output_tokens: 1500 }, content: [{ type: "text", text: "Let me work through this" }] };
    const start = { ...cut, stop_reason: "end_turn", content: [{ type: "text", text: '{"topics":["start"],"wantsEstimate":false}' }] };
    for (const model of [vi.fn().mockResolvedValue(cut), vi.fn().mockRejectedValue(new Error("down")), vi.fn().mockResolvedValue(start)]) {
      const body = await ask(model);
      expect(body).toMatchObject({ status: "answered", readBy: "rules" });
      expect(body.answer).toContain("$13,735");
      expect(model).toHaveBeenCalledOnce();
      expect(model.mock.calls[0][0].max_tokens).toBe(1500);
    }
    // A question the rules cannot read still gets all three tries, and never a guess.
    const model = vi.fn().mockResolvedValue(cut);
    expect(await ask(model, "grad student 6 or 9 credits in fall and 9 spring, full time 9. how much")).toMatchObject({ status: "answered", readBy: "none", answer: couldNotRead, tools: [], tries: [{ exact: false }, { exact: true }, { exact: true }] });
    expect(model).toHaveBeenCalledTimes(3);
    // With nothing to fall back on, the service gets twice the room.
    expect(model.mock.calls[0][0].max_tokens).toBe(3000);
  } finally { log.mockRestore(); info.mockRestore(); }
});

it("picks a reviewed answer by plain words, and never a wrong one for a known question", () => {
  let picked = 0;
  for (const c of cases) {
    if (readPlainly(c.say)) continue;
    const id = pickTopic(c.say.at(-1)!);
    if (!id) continue;
    picked++;
    for (const has of c.has) expect(topicText(id), `${id}: ${c.say.join(" | ")}`).toContain(has);
    for (const not of c.not ?? []) expect(topicText(id), `${id}: ${c.say.join(" | ")}`).not.toContain(not);
  }
  expect(picked).toBeGreaterThanOrEqual(45);
  expect(pickTopic("whats this reduced annual loan limit thing, and does it hit me if im not full time?")).toBe("overview");
  expect(pickTopic("why did my roommate move out")).toBeNull();
});

it("does not take a full-time number for a school name", () => {
  expect(privateInput.test("full time at my school is 12 a term")).toBe(false);
  expect(privateInput.test("my school is Lakeside")).toBe(true);
});
