import Anthropic from "@anthropic-ai/sdk";
import type { MessageParam } from "@anthropic-ai/sdk/resources/messages";
import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";
import { createHmac, timingSafeEqual } from "node:crypto";
import { QuickStudentInput, quickStudentEstimate } from "@/lib/quick-student-estimate";
import { CalculateV2InputSchema } from "@/lib/sor-v2-contract";
import { handleCalculateRequest } from "@/lib/api-calculate";
import { unsupportedNumbers } from "./evidence";
import { saveQuestion } from "./question-log.server";
import rules from "./rules.json";

const MODEL = "claude-haiku-5-5";
const Body = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(2000),
    signature: z.string().regex(/^[0-9a-f]{64}$/).optional(),
  }).strict()).min(1).max(23),
}).strict();
const buckets = new Map<string, { reset: number; count: number }>();
const hour = 3600000;
const privateInput = /\b(?:\d{3}-\d{2}-\d{4}|\d{9}|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:student\s*id|ssn|social security number|date of birth|dob)\b|(?:my name is|i attend\b(?!\s+(?:(?:part|half|full)[ -]time|less[ -]than[ -]full[ -]time)\b(?!\s+at\b))|i study at|my school is)\b)/i;
const rates = { input: 0.10, output: 0.50, write: 0.125, read: 0.01 };
const system = [
  "Explain reduced annual Direct Loan limits in 2026-27 and later in plain language. Never decide eligibility. Use only the rules excerpt and cite its public sources. Keep conflicts labeled; do not invent a rule or resolve an open question.",
  "When you know the student's level, credits per term, and the school's full-time number, call quick_student_estimate before asking anything else. Ask only for facts the student can answer, one short question at a time. After the estimate, ask only the questions it lists in askNext. Ask year and dependency only for undergraduates. Do not ask for an annual total if given full-time credits per term.",
  "Every dollar amount and percentage must appear in a tool result from this conversation. Do not calculate numbers yourself. Show the tool's stated assumptions and rounded percentage. Explain what changed, why it applies, the math, and why last year differed only if asked. Close with an aid office step only when the answer depends on a school decision.",
  "Write plain text without Markdown. Never announce a calculation: call the tool. Nonstandard terms are covered only when substantially equal and at least 9 weeks long; other nonstandard terms use BBAY 3, where the reduction is not required.",
  "Do not ask for or repeat identifiers, names, dates of birth, or school names. No tool for Pell, repayment, changing COD records, or traditional remaining-period proration. For unrelated questions refer to studentaid.gov. For clock hour, nonterm, or BBAY 3, explain not required without a dollar estimate. For unresolved calendars give no amounts.",
  "Rules excerpt: " + JSON.stringify(rules),
].join("\n");

function toolSchema(schema: z.ZodTypeAny) {
  return zodToJsonSchema(schema, { $refStrategy: "none" }) as Anthropic.Tool.InputSchema;
}
const tools: Anthropic.Tool[] = [
  { name: "quick_student_estimate", description: "Estimate annual Direct Loans from level, enrolled credits and full-time credits.", input_schema: toolSchema(QuickStudentInput) },
  { name: "calculate_sor", description: "Calculate a complete school-specific scenario using the SOR v2 contract.", input_schema: toolSchema(CalculateV2InputSchema) },
];

function reserve(request: Request, key: string) {
  const address = request.headers.get("cf-connecting-ip");
  if (!address) return false;
  const now = Date.now();
  for (const [hash, value] of buckets) if (value.reset <= now) buckets.delete(hash);
  const id = createHmac("sha256", key).update(`ask|${address}`).digest("hex");
  const entry = buckets.get(id);
  if (entry && entry.count >= 20) return false;
  if (!entry && buckets.size >= 5000) return false;
  buckets.set(id, { reset: entry?.reset ?? now + hour, count: (entry?.count ?? 0) + 1 });
  return true;
}

const fallback = (reason: string) => Response.json({ status: "fallback", reason }, { headers: { "Cache-Control": "no-store" } });
// Internal notes that should never reach a visitor.
const leaked = /<\/?think(?:ing)?>|^\s*\[thinking\]/i;
const reply = (data: object) => Response.json(data, { headers: { "Cache-Control": "no-store" } });
type Turn = { role: "user" | "assistant"; content: string };
// Proof that an assistant turn is the reply this server gave to exactly the conversation before it.
export function signReply(key: string, turns: Turn[]) {
  return createHmac("sha256", key).update("ask-reply|" + JSON.stringify(turns.map(({ role, content }) => [role, content]))).digest("hex");
}
function genuineHistory(key: string, turns: (Turn & { signature?: string | undefined })[]) {
  return turns.every(({ role, signature }, i) => {
    if (role === "user") return true;
    if (!signature) return false;
    return timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(signReply(key, turns.slice(0, i + 1)), "hex"));
  });
}
const apiKey = () => process.env["ANTHROPIC_API_KEY"]?.trim();
export const askEnabled = () => !!apiKey();
// Status and error type only. The message can repeat request content, so it is never logged.
function logFailure(error: unknown) {
  if (!(error instanceof Anthropic.APIError)) return console.warn("Ask SOR failure", { kind: error instanceof Error ? error.name : "unknown" });
  const body = error.error as { error?: { type?: string } } | undefined;
  console.warn("Ask SOR failure", { status: error.status ?? null, type: body?.error?.type ?? null, requestId: error.requestID ?? null });
}

async function runTool(name: string, input: unknown, request: Request) {
  if (name === "quick_student_estimate") {
    const parsed = QuickStudentInput.safeParse(input);
    return parsed.success ? quickStudentEstimate(parsed.data) : { status: "needs_input" };
  }
  if (name !== "calculate_sor" || !CalculateV2InputSchema.safeParse(input).success) return { status: "needs_input" };
  const headers = new Headers({ "Content-Type": "application/json" });
  const address = request.headers.get("cf-connecting-ip");
  if (address) headers.set("cf-connecting-ip", address);
  const response = await handleCalculateRequest(new Request(new URL("/api/public/v2/calculate", request.url), {
    method: "POST", headers, body: JSON.stringify(input),
  }), "v2");
  if (!response.ok) return { status: "needs_input" };
  const data = await response.json();
  const { meta: _meta, requestId: _requestId, ...calculation } = data;
  return calculation;
}

export async function handleAsk(request: Request, deps = {
  key: apiKey(),
  reserve,
  create: (key: string) => new Anthropic({ apiKey: key, timeout: 20000, maxRetries: 0 }).messages,
  save: saveQuestion,
}) {
  if (!deps.key) return fallback("unavailable");
  if (request.headers.get("origin") && request.headers.get("origin") !== new URL(request.url).origin) return fallback("unavailable");
  if (!(request.headers.get("content-type") || "").startsWith("application/json")) return fallback("invalid_input");
  try {
    const reader = request.body?.getReader();
    if (!reader) return fallback("invalid_input");
    const decoder = new TextDecoder();
    let raw = "", size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 24_000) { await reader.cancel(); return fallback("invalid_input"); }
      raw += decoder.decode(value, { stream: true });
    }
    const parsed = Body.safeParse(JSON.parse(raw + decoder.decode()));
    if (!parsed.success) return fallback("invalid_input");
    const history: Turn[] = parsed.data.messages.map(({ role, content }) => ({ role, content }));
    const messages: MessageParam[] = [...history];
    if (messages.length % 2 === 0 || messages.some((m, i) => m.role !== (i % 2 ? "assistant" : "user"))) return fallback("invalid_input");
    // Test runs send this header so they do not mix with real questions.
    const save = async (outcome: Parameters<typeof saveQuestion>[0]["outcome"], usedCalculator = false) => {
      if (request.headers.get("x-ask-test") === "1") return;
      await deps.save({ question: history.at(-1)!.content, outcome, followUp: history.length > 1, usedCalculator });
    };
    if (parsed.data.messages.some(({ content }) => privateInput.test(content))) {
      if (deps.reserve(request, deps.key)) await save("private_info_blocked");
      return reply({ status: "privacy", answer: "I do not need names, school names, or identifying information. Remove it and try again.", tools: [], cost: 0 });
    }
    if (!genuineHistory(deps.key, parsed.data.messages)) return fallback("invalid_input");
    if (!deps.reserve(request, deps.key)) return fallback("visitor_limit");
    const model = deps.create(deps.key);
    const results: { name: string; result: unknown }[] = [];
    const usage = { input: 0, output: 0, write: 0, read: 0 };
    const cost = () => (Object.keys(usage) as (keyof typeof usage)[]).reduce((total, k) => total + usage[k] * rates[k], 0) / 1e6;
    let answered = false, retried = false, detail = "stopped";
    // Test runs also get the reason, never any text.
    const failed = () => request.headers.get("x-ask-test") === "1" ? reply({ status: "fallback", reason: "unavailable", detail }) : fallback("unavailable");
    try {
      for (let round = 0; round < 4; round++) {
        const response = await model.create({
          model: MODEL, max_tokens: 2500, output_config: { effort: "low" },
          system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
          tools, messages,
        });
        usage.input += response.usage.input_tokens;
        usage.output += response.usage.output_tokens;
        usage.write += response.usage.cache_creation_input_tokens ?? 0;
        usage.read += response.usage.cache_read_input_tokens ?? 0;
        if (response.stop_reason === "refusal" || response.stop_reason === "max_tokens") { detail = response.stop_reason; break; }
        if (response.stop_reason === "tool_use") {
          const blocks = response.content.filter((block) => block.type === "tool_use");
          if (!blocks.length || results.length + blocks.length > 4) break;
          messages.push({ role: "assistant", content: response.content });
          const content = [];
          for (const { name, input, id } of blocks) {
            const result = JSON.stringify(input).match(privateInput) ? { status: "needs_input" } : await runTool(name, input, request);
            results.push({ name, result });
            content.push({ type: "tool_result" as const, tool_use_id: id, content: JSON.stringify(result) });
          }
          messages.push({ role: "user", content });
        } else {
          const answer = response.content.flatMap((block) => block.type === "text" ? [block.text] : []).join("\n").trim();
          if (!answer || leaked.test(answer)) { detail = answer ? "internal_text" : "empty"; break; }
          if (unsupportedNumbers(answer, results.map(({ result }) => result)).length) {
            detail = "unsupported_number";
            if (retried) break;
            retried = true;
            messages.push({ role: "assistant", content: response.content }, { role: "user", content:
              "Rewrite that answer. Use only dollar amounts and percentages that appear in a tool result. Call the tool first if you have the facts. Leave out every other amount, including base limits. Do not mention this request." });
            continue;
          }
          answered = true;
          await save("answered", results.length > 0);
          return reply({ status: "answered", answer, signature: signReply(deps.key, [...history, { role: "assistant", content: answer }]), tools: results, cost: cost() });
        }
      }
      return failed();
    } catch (error) {
      logFailure(error);
      detail = error instanceof Anthropic.APIError ? `service_${error.status ?? "unreachable"}` : "error";
      return failed();
    } finally {
      if (!answered) await save("no_answer", results.length > 0);
      if (Object.values(usage).some(Boolean)) console.info("Ask SOR usage", { ...usage, cost: cost() });
    }
  } catch (error) {
    logFailure(error);
    return fallback("unavailable");
  }
}
