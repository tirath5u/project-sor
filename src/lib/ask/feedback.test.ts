import { beforeEach, expect, it, vi } from "vitest";
import { handleExport, handleFeedback } from "./feedback.server";
import { visitorOf } from "./visitor";

const db = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: db }));
const ref = "3f0c1f0e-6a0b-4c1e-9a53-0d7c5a3b2e11";
const send = async (body: object, headers: Record<string, string> = {}) =>
  handleFeedback(
    new Request("https://sor.example/api/ask-feedback", {
      method: "POST",
      headers: { origin: "https://sor.example", ...headers },
      body: JSON.stringify(body),
    }),
  );
beforeEach(() => {
  db.rpc.mockReset().mockReturnValue({ abortSignal: async () => ({ error: null }) });
  db.from.mockReset();
});

it("saves a rating and removes contact details from a comment", async () => {
  expect(
    await (await send({ ref, rating: "no", comment: "Call me at 555-123-4567" })).json(),
  ).toEqual({ status: "saved" });
  expect(db.rpc).toHaveBeenCalledWith("rate_ask_question", {
    p_ref: ref,
    p_rating: "no",
    p_comment: "Call me at [removed]",
  });
});

it("refuses private details, bad input, other sites, and test traffic", async () => {
  expect(
    await (await send({ ref, rating: "no", comment: "My SSN is 123-45-6789" })).json(),
  ).toEqual({ status: "privacy" });
  expect((await send({ ref, rating: "great" })).status).toBe(400);
  expect((await send({ ref: "1", rating: "yes" })).status).toBe(400);
  expect((await send({ ref, rating: "yes" }, { origin: "https://other.example" })).status).toBe(
    403,
  );
  await send({ ref, rating: "yes" }, { "x-ask-test": "1" });
  expect(db.rpc).not.toHaveBeenCalled();
});

it("says when a rating could not be saved", async () => {
  db.rpc.mockReturnValue({ abortSignal: async () => ({ error: { code: "PGRST202" } }) });
  expect(await (await send({ ref, rating: "yes" })).json()).toEqual({ status: "unavailable" });
});

it("keeps the download closed without the right key", async () => {
  const get = (auth?: string, key?: string) =>
    handleExport(
      new Request("https://sor.example/api/ask-export?after=5", {
        headers: auth ? { authorization: `Bearer ${auth}` } : {},
      }),
      key,
    );
  const key = "test-only-key-that-is-long-enough";
  expect((await get(key, undefined)).status).toBe(404);
  expect((await get("short", "short")).status).toBe(404);
  expect((await get(undefined, key)).status).toBe(404);
  expect((await get("wrong", key)).status).toBe(404);
  expect(db.from).not.toHaveBeenCalled();
  const gt = vi.fn(() => ({
    order: () => ({ limit: async () => ({ data: [{ id: 6, question: "x", ref }], error: null }) }),
  }));
  db.from.mockReturnValue({ select: () => ({ gt }) });
  const body = await (await get(key, key)).json();
  expect(gt).toHaveBeenCalledWith("id", 5);
  expect(body).toEqual({ rows: [{ id: 6, question: "x" }] });
});

it("records only general visitor details", () => {
  const visitor = (agent: string, country = "US") =>
    visitorOf(
      new Request("https://sor.example", {
        headers: { "user-agent": agent, "cf-ipcountry": country, "cf-connecting-ip": "192.0.2.1" },
      }),
      "www.linkedin.com",
    );
  expect(
    visitor(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605 Mobile/15E148 [LinkedInApp]/9.1",
    ),
  ).toEqual({
    device: "Phone",
    system: "iOS",
    browser: "LinkedIn app",
    country: "US",
    cameFrom: "www.linkedin.com",
  });
  expect(
    visitor("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36 Edg/140.0", "XX"),
  ).toMatchObject({ device: "Computer", system: "Windows", browser: "Edge", country: null });
  expect(
    visitor("Mozilla/5.0 (Linux; Android 16; SM-X900) Chrome/140.0 Safari/537.36"),
  ).toMatchObject({ device: "Tablet", system: "Android", browser: "Chrome" });
});
