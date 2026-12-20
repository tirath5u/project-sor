import { expect, it, vi } from "vitest";
import { handleAsk } from "./ask.server";

const input = { level: "graduate", terms: [{ credits: 6 }, { credits: 6 }], fullTimeCreditsPerTerm: 9 };
const request = (messages: object[] = [{ role: "user", content: "Graduate, 6 credits each term, 9 full time." }]) =>
  new Request("https://example.test/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages }) });
const usage = { input_tokens: 500, output_tokens: 20 };
const response = (text: string) => ({ stop_reason: "end_turn", usage, content: [{ type: "text", text }] });
const deps = (create: ReturnType<typeof vi.fn>, key: string | undefined = "mock-key") =>
  ({ key, reserve: vi.fn(() => true), create: () => ({ create }) }) as unknown as NonNullable<Parameters<typeof handleAsk>[1]>;

it("uses the shared estimator, sends the trusted tool result to the model, and logs no text", async () => {
  const log = vi.spyOn(console, "info").mockImplementation(() => {});
  try {
    const model = vi.fn().mockResolvedValueOnce({ stop_reason: "tool_use", usage, content: [{ type: "tool_use", id: "test", name: "quick_student_estimate", input }] })
      .mockResolvedValueOnce(response("Estimated: 67%, or $13,735."));
    const res = await handleAsk(request(), deps(model));
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.json();
    expect(body).toMatchObject({ status: "answered", tools: [{ result: { estimate: { sorPercent: 0.67, reducedUnsub: 13735 } } }] });
    expect(JSON.stringify(body)).not.toContain("mock-key");
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/Graduate|mock-key|Estimated/);
  } finally { log.mockRestore(); }
});

it("fails closed on missing key, refused or ungrounded model replies, and quota", async () => {
  const model = vi.fn().mockResolvedValue(response("Try $42."));
  for (const dep of [{ ...deps(model), key: undefined }, { ...deps(model), reserve: () => false }]) {
    expect((await (await handleAsk(request(), dep)).json()).status).toBe("fallback");
  }
  expect(model).not.toHaveBeenCalled();
  expect((await (await handleAsk(request(), deps(model))).json()).status).toBe("fallback");
  model.mockResolvedValue({ stop_reason: "refusal", usage, content: [] });
  expect((await (await handleAsk(request(), deps(model))).json()).status).toBe("fallback");
});

it("rejects identifier text and more than 12 turns before sending to Anthropic", async () => {
  const model = vi.fn();
  const identified = request([{ role: "user", content: "My student ID is 123456789" }]);
  expect((await (await handleAsk(identified, deps(model))).json()).status).toBe("privacy");
  const tooLong = request(Array.from({ length: 25 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "test" })));
  expect((await (await handleAsk(tooLong, deps(model))).json()).reason).toBe("invalid_input");
  expect(model).not.toHaveBeenCalled();
});
