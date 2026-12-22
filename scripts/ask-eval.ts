// Usage: bun scripts/ask-eval.ts <site> [first] [last]. Each message is one paid AI request, or two after a retry.
import { cases, check } from "./ask-cases";

const base = process.argv[2] || "https://sor.myproduct.life";
const first = Number(process.argv[3] ?? 1), last = Number(process.argv[4] ?? 20);
let failed = 0, asked = 0;
for (const [index, item] of cases.entries()) {
  if (index + 1 < first || index + 1 > last) continue;
  const messages: object[] = [];
  let data: any = {};
  for (const content of item.say) {
    messages.push({ role: "user", content });
    asked++;
    const res = await fetch(new URL("/api/ask", base), {
      method: "POST", headers: { "Content-Type": "application/json", "x-ask-test": "1" }, body: JSON.stringify({ messages }),
    });
    data = await res.json();
    if (data.status !== "answered") break;
    messages.push({ role: "assistant", content: data.answer, signature: data.signature });
  }
  const problems = data.answer ? check(data.answer, item) : [`no answer: ${data.detail ?? data.reason}`];
  if (problems.length) failed++;
  console.log(`${problems.length ? "FAIL" : "PASS"} ${index + 1} ${item.say.at(-1)}${problems.length ? `\n     ${problems.join("; ")}\n     read as ${JSON.stringify(data.reading)}` : ""}`);
}
console.log(`${failed} failed. Questions sent: ${asked}`);
if (failed) process.exitCode = 1;
