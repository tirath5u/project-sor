import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { composeAnswer } from "./compose";
import { topicText } from "./topics";
import { nextFor } from "./next-links";
import { readPlainly } from "./plain-reader";
import { couldNotRead, pickTopic } from "./plain-topics";
import { exceptionAnswer, keepStatedFacts, parseReading, readerPrompt, readingFormat, readingFormatNote, type Reading } from "./read-question";
import { privateInput, scrub } from "./private-input";
import { saveQuestion } from "./question-log.server";
import { visitorOf } from "./visitor";

const MODEL = "claude-haiku-5-5";
const Body = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(4000),
    signature: z.string().regex(/^[0-9a-f]{64}$/).optional(),
  }).strict().refine((m) => m.role === "assistant" || m.content.length <= 2000)).min(1).max(23),
  cameFrom: z.string().regex(/^[a-z0-9.-]{1,80}$/i).optional(),
}).strict();
const buckets = new Map<string, { reset: number; count: number }>();
const hour = 3600000;
const rates = { input: 0.10, output: 0.50, write: 0.125, read: 0.01 };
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

/** A one-word cause for test runs, never the message itself. */
const refusedFor = (error: { message: string }) => /balance|insufficient|quota|billing|spend|usage limit|credits? (?:is|are|has|have|exhausted)/i.test(error.message) ? "_balance" : "";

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
      if (size > 80_000) { await reader.cancel(); return fallback("invalid_input"); }
      raw += decoder.decode(value, { stream: true });
    }
    const parsed = Body.safeParse(JSON.parse(raw + decoder.decode()));
    if (!parsed.success) return fallback("invalid_input");
    const history: Turn[] = parsed.data.messages.map(({ role, content }) => ({ role, content }));
    if (history.length % 2 === 0 || history.some((m, i) => m.role !== (i % 2 ? "assistant" : "user"))) return fallback("invalid_input");
    // Test runs send this header so they do not mix with real questions.
    const isTest = request.headers.get("x-ask-test") === "1";
    const ref = randomUUID();
    const save = async (outcome: Parameters<typeof saveQuestion>[0]["outcome"], usedCalculator = false, answer?: string) => {
      if (isTest) return;
      await deps.save({ question: history.at(-1)!.content, outcome, followUp: history.length > 1, usedCalculator, ref, answer, visitor: visitorOf(request, parsed.data.cameFrom) });
    };
    const flagged = history.filter(({ role, content }) => role === "user" && privateInput.test(content));
    if (flagged.length) {
      if (deps.reserve(request, deps.key)) await save("private_info_blocked");
      // Asking whether an SSN is needed gets a plain no. It is still never sent on.
      const asking = flagged.every(({ content }) => !/\d/.test(content) && /\b(?:do|does|will|would|should|must|why|have to)\b.*\b(?:need|want|ask|give|share|send|enter|provide|tell)\b/i.test(content));
      return reply({ status: "privacy", answer: asking ? topicText("sharedPrivacy") : "I do not need names, school names, or identifying information. Remove it and try again.", tools: [], cost: 0 });
    }
    if (!genuineHistory(deps.key, parsed.data.messages)) return fallback("invalid_input");
    if (!deps.reserve(request, deps.key)) return fallback("visitor_limit");
    const model = deps.create(deps.key);
    const usage = { input: 0, output: 0, write: 0, read: 0 };
    const cost = () => (Object.keys(usage) as (keyof typeof usage)[]).reduce((total, k) => total + usage[k] * rates[k], 0) / 1e6;
    // The model needs what the student said and the last thing it was asked, not every earlier answer.
    const student = history.filter(({ role }) => role === "user").map(({ content }) => scrub(content));
    const asked = history.at(-2)?.content;
    const content = JSON.stringify({ earlierStudentMessages: student.slice(0, -1), lastReplyShown: asked, latestStudentMessage: student.at(-1) })
      + "\n\nFill in the form for latestStudentMessage. Do not answer it, even when it is off topic. Reply with only the JSON object.";
    const started = Date.now();
    let answered = false, detail = "stopped", exact = false, exactRefused = false, simple = false;
    // For test runs only: how each try ended, without any of its text.
    const tries: { exact: boolean; ended: string; tokens?: number; ms: number }[] = [];
    const finish = async (reading: Reading, readBy: "service" | "rules") => {
      const facts = keepStatedFacts(reading, student.map((text) => text.replaceAll("\n", " ")).join("\n"), asked, exceptionAnswer(history));
      const { answer, tools } = composeAnswer(facts);
      return { facts, answer, send: async () => {
        answered = true;
        await save("answered", tools.length > 0, answer);
        return reply({
          status: "answered", answer, signature: signReply(deps.key!, [...history, { role: "assistant", content: answer }]), tools, cost: cost(), ref,
          next: nextFor(facts.topics, facts, (tools[0]?.result as { estimate?: { fullTimeYearCredits: number } } | undefined)?.estimate),
          ...(isTest ? { reading: facts, readBy, tries } : {}),
        });
      } };
    };
    // An ordinary amount question can be read by fixed rules, so it still gets an answer when the service does not help.
    const plain = readPlainly(student);
    try {
      // Up to two more tries cover an unreadable form or a brief service error, unless the visitor has already waited long
      // or the fixed rules can read the question. With no fixed rules to fall back on, the service gets twice the room.
      let attempts = plain ? 1 : 3;
      for (let attempt = 0; attempt < attempts && Date.now() - started < 25_000; attempt++) {
        let response;
        const began = Date.now();
        try {
          response = await model.create({
            model: MODEL, max_tokens: plain ? 1500 : 3000,
            ...(simple ? {} : { thinking: { type: "adaptive" as const }, output_config: { effort: "medium" as const, ...(exact ? { format: readingFormat } : {}) } }),
            system: [{ type: "text", text: readerPrompt, cache_control: { type: "ephemeral" } }],
            messages: [{ role: "user", content: exact ? `${content} ${readingFormatNote}` : content }],
          }, { timeout: plain ? 12_000 : 20_000 });
        } catch (error) {
          logFailure(error);
          detail = error instanceof Anthropic.APIError ? `service_${error.status ?? "unreachable"}${refusedFor(error)}` : "error";
          tries.push({ exact, ended: detail, ms: Date.now() - began });
          // If the service will not take the exact shape, go back to the plain request.
          if (exact && error instanceof Anthropic.APIError && error.status === 400) { exact = false; exactRefused = true; continue; }
          // The service may have stopped taking one of the optional settings, so ask once more without them.
          if (!simple && error instanceof Anthropic.APIError && error.status === 400 && !refusedFor(error)) { simple = true; exactRefused = true; attempts++; continue; }
          if (error instanceof Anthropic.APIError && (error.status === undefined || error.status === 429 || error.status >= 500)) continue;
          break;
        }
        usage.input += response.usage.input_tokens;
        usage.output += response.usage.output_tokens;
        usage.write += response.usage.cache_creation_input_tokens ?? 0;
        usage.read += response.usage.cache_read_input_tokens ?? 0;
        tries.push({ exact, ended: response.stop_reason ?? "unknown", tokens: response.usage.output_tokens, ms: Date.now() - began });
        if (response.stop_reason === "refusal") { detail = "refusal"; break; }
        const reading = parseReading(response.content.flatMap((block) => block.type === "text" ? [block.text] : []).join("\n"));
        // A reply can run long and get cut off before the form. The next try makes the service return only the form.
        if (!reading) { detail = response.stop_reason === "max_tokens" ? "cut_off" : "unreadable"; exact = !exactRefused; continue; }
        const result = await finish(reading, "service");
        // The general opening is wrong for someone who already gave credits, so read the message once more.
        if (attempt === 0 && result.answer === topicText("start") && (plain || /\d\s*(?:credits?|hours?|units?)\b/i.test(student.at(-1)!))) { detail = "missed_facts"; exact = true; continue; }
        return await result.send();
      }
      if (plain) return await (await finish(plain, "rules")).send();
      // Never leave the visitor with nothing: give the reviewed answer the words point to, or say how to ask.
      const topic = pickTopic(student.at(-1)!);
      const answer = topic ? topicText(topic) : couldNotRead;
      if (topic) { answered = true; await save("answered", false, answer); }
      return reply({
        status: "answered", answer, signature: signReply(deps.key, [...history, { role: "assistant", content: answer }]), tools: [], cost: cost(), next: nextFor(topic ? [topic] : []),
        ...(topic ? { ref } : {}), ...(isTest ? { readBy: topic ? "words" : "none", detail, tries } : {}),
      });
    } finally {
      if (!answered) await save("no_answer");
      if (Object.values(usage).some(Boolean)) console.info("Ask SOR usage", { ...usage, cost: cost() });
    }
  } catch (error) {
    logFailure(error);
    return fallback("unavailable");
  }
}
