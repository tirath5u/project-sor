import { afterEach, expect, it, vi } from "vitest";
import { handleAsk } from "./ask.server";
import { redact, saveQuestion, topicOf } from "./question-log.server";

const ref = "3f0c1f0e-6a0b-4c1e-9a53-0d7c5a3b2e11";
const visitor = { device: "Phone", system: "iOS", browser: "Safari", country: "US", cameFrom: null };
const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc } }));
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

const ask = async (content: string, text: string | null, headers = {}) => {
  const save = vi.fn(async () => {});
  const create = vi.fn(async () => text === null ? Promise.reject(new Error("down")) :
    ({ stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: "text", text }] }));
  const res = await handleAsk(new Request("https://example.test/api/ask", {
    method: "POST", headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ messages: [{ role: "user", content }] }),
  }), { key: "mock-key", reserve: () => true, save, create: () => ({ create }) } as unknown as Parameters<typeof handleAsk>[1]);
  return { save, status: (await res.json()).status };
};

it("saves each question once with its outcome", async () => {
  const good = await ask("How many credits do I need?", '{"topics":["start"]}');
  expect(good.status).toBe("answered");
  expect(good.save).toHaveBeenCalledOnce();
  expect(good.save).toHaveBeenCalledWith(expect.objectContaining({ question: "How many credits do I need?", outcome: "answered", followUp: false, usedCalculator: false }));
  const down = await ask("How many credits do I need?", null);
  expect(down.status).toBe("answered");
  expect(down.save).toHaveBeenCalledOnce();
  expect(down.save).toHaveBeenCalledWith(expect.objectContaining({ outcome: "no_answer" }));
  expect((await ask("How many credits?", '{"topics":["start"]}', { "x-ask-test": "1" })).save).not.toHaveBeenCalled();
});

it("never stores the text of a question blocked for private information", async () => {
  const { save, status } = await ask("My SSN is 123-45-6789", "x");
  expect(status).toBe("privacy");
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ outcome: "private_info_blocked" }));
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-only");
  rpc.mockReturnValue({ abortSignal: async () => ({ error: null }) });
  await saveQuestion({ question: "My SSN is 123-45-6789", outcome: "private_info_blocked", followUp: false, usedCalculator: false, ref, visitor });
  expect(JSON.stringify(rpc.mock.calls)).not.toContain("6789");
  expect(rpc.mock.calls[0]![1]).toMatchObject({ p_question: null });
});

it("removes contact details but keeps loan amounts and credits", () => {
  expect(redact("Call 555-123-4567 or a@b.co, born 1/2/2004, see https://x.test/a")).not.toMatch(/4567|b\.co|2004|x\.test/);
  const plain = "I take 6.5 of 12 credits in 2026-27 with $100,000 cost and 20500 in loans";
  expect(redact(plain)).toBe(plain);
});

it("saves the result and falls back until the database is updated", async () => {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-only");
  rpc.mockReset().mockReturnValueOnce({ abortSignal: async () => ({ error: { code: "PGRST202" } }) }).mockReturnValue({ abortSignal: async () => ({ error: null }) });
  await saveQuestion({ question: "x", outcome: "answered", followUp: false, usedCalculator: true, ref, visitor, answer: "Based on: y\n\nEstimated limit for the year: $14,760 Unsubsidized.\n\nWhy: z" });
  expect(rpc.mock.calls[0]).toEqual(["save_ask_question_v2", expect.objectContaining({ p_ref: ref, p_result: "Estimated limit for the year: $14,760 Unsubsidized.", p_device: "Phone" })]);
  expect(rpc.mock.calls[1]![0]).toBe("save_ask_question");
  expect(rpc.mock.calls[1]![1]).not.toHaveProperty("p_device");
});

it("labels topics", () => {
  expect(topicOf("Is Grad PLUS reduced?")).toBe("Grad PLUS");
  expect(topicOf("My program is clock hours")).toBe("Nonterm or other calendar");
  expect(topicOf("Hello")).toBe("Other");
});

it("ignores storage failures", async () => {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-only");
  rpc.mockReturnValue({ abortSignal: async () => { throw new Error("storage"); } });
  await expect(saveQuestion({ question: "x", outcome: "answered", followUp: false, usedCalculator: false, ref, visitor })).resolves.toBeUndefined();
});
