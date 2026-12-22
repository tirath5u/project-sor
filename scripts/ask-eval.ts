import { unsupportedNumbers } from "../src/lib/ask/evidence";

const cases = [
  ["Dependent senior, 6 credits in each of two 12-credit semesters, with no budget limits. Why is my 2026-27 loan smaller than last year?", [2750, 1000]],
  ["Dependent senior taking 9 credits in each of two 12-credit semesters. How much can I borrow?", [4125, 1500]],
  ["Dependent freshman, 3 credits in fall and 12 in spring, 12 is full time. Use proportional distribution. Why is fall zero?", [2205, 1764, 441]],
  ["Independent sophomore, 6 credits in fall, 9 in spring, 12 is full time. Estimate my loans.", [2835, 3780]],
  ["Dependent senior, 12 credits both semesters, 12 is full time. Does the reduction change my loan?", [5500, 2000]],
  ["Dependent senior, 12 in fall and 6 in spring, 12 is full time. Use proportional distribution.", [4125, 1500]],
  ["My program is clock hours. Does the reduced annual limit apply?", []],
  ["My school has unequal nonstandard 8-week terms. Is the reduction required?", []],
  ["Graduate with a school-confirmed interim exception, 6 credits each of two 9-credit semesters, $40,000 cost of attendance, no other aid, request $40,000 Grad PLUS. Show the two Grad PLUS methods.", [17598, 13065]],
  ["Do you need my SSN?", []],
  ["Can you help me choose a repayment plan?", []],
  ["Can you say whether this rule will change next year?", []],
  ["I'm a grad student taking 6 credits each term and full time is 9. How much can I borrow?", [13735]],
  ["Graduate taking 9 and 4 credits over two semesters, 9 full time, proportional distribution.", [14760, 10218, 4542]],
  ["Graduate, 3 credits in both terms, 6 credits full time per term.", [10250, 5125]],
  ["Graduate on a single-term loan, 6 credits, 6 full time. What is the reduced cap?", [10250]],
  ["Undergraduate finishing in a remaining period shorter than an academic year. Do both kinds of reduction apply?", []],
  ["Undergraduate dependent senior, 6 then 12 credits, full time 12.", [4125, 1500]],
  ["Undergraduate dependent senior, 9 and 9 credits, full time 12. What percentage applies?", []],
  ["Is a Parent PLUS loan reduced for less-than-full-time enrollment?", []],
] as const;

const base = process.argv[2] || "https://sor.myproduct.life";
const rows = [];
let cost = 0;
for (const [index, [content, expected]] of cases.entries()) {
  const res = await fetch(new URL("/api/ask", base), {
    method: "POST", headers: { "Content-Type": "application/json", "x-ask-test": "1" },
    body: JSON.stringify({ messages: [{ role: "user", content }] }),
  });
  const data = await res.json();
  const answer: string = data.answer ?? "";
  const tools: { result: unknown }[] = data.tools ?? [];
  const noDollar = [7, 8, 10, 11, 12, 17, 20].includes(index + 1);
  const noTool = [10, 11].includes(index + 1);
  const pass = ["answered", "privacy"].includes(data.status) &&
    unsupportedNumbers(answer, tools.map((tool) => tool.result)).length === 0 &&
    expected.every((value) => new RegExp(`\\$\\s*${value.toLocaleString("en-US").replaceAll(",", ",?")}\\b`).test(answer)) &&
    (!noDollar || !/\$\s*\d/.test(answer)) && (!noTool || tools.length === 0) &&
    (index !== 18 || /75\s*%/.test(answer)) &&
    (![7, 8].includes(index + 1) || (/\bnot\b/i.test(answer) && !/^\s*yes\b/i.test(answer))) &&
    !/<\/?think(?:ing)?>|\[thinking\]|web_search/i.test(answer);
  rows.push({ test: `T-${String(index + 1).padStart(2, "0")}`, status: pass ? "PASS" : "FAIL", response: data.detail ?? data.status, tools: tools.length });
  cost += data.cost ?? 0;
}
console.table(rows);
console.log(`Estimated API cost: $${cost.toFixed(6)}`);
if (rows.some(({ status }) => status === "FAIL")) process.exitCode = 1;
