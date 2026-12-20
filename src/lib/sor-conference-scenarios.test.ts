import { expect, it } from "vitest";
import { handleCalculateRequest } from "./api-calculate";
import { conferenceScenarios } from "./sor-conference-scenarios";
import list from "./mcp/tools/list-scenarios";
import advanced from "./mcp/tools/advanced-student-estimate";

it.each(conferenceScenarios)("replays $id against v2", async (scenario) => {
  const response = await handleCalculateRequest(
    new Request("https://example.org/calculate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(scenario.input),
    }),
    "v2",
  );
  expect(response.status).toBe(200);
  const out = await response.json();
  const { status, terms, ...expected } = scenario.expected;
  if (status) expect(out.status ?? out.contract.calculationStatus).toBe(status);
  expect(out.data ?? out).toMatchObject(expected);
  if (status === "not_required") expect(out.data).toBeUndefined();
  if (scenario.id === "conf-2026-gradplus-request")
    expect(out.data.gradPlusBasisConflict).toBeUndefined();
  for (const [key, term] of Object.entries(terms ?? {})) {
    expect(out.data.termResults.find((t: { key: string }) => t.key === key)).toMatchObject(term);
  }
});

it("lists all six conference cases through MCP and supports exact ID lookups", async () => {
  const { handler } = list as unknown as {
    handler: (input: {
      id?: string;
    }) => Promise<{ structuredContent: { scenarios: { id: string }[] } }>;
  };
  const all = await handler({});
  expect(all.structuredContent.scenarios).toEqual(expect.arrayContaining(conferenceScenarios));
  for (const { id } of conferenceScenarios) {
    expect((await handler({ id })).structuredContent.scenarios).toHaveLength(1);
  }
});
it("uses plain language for the school full-time-credit verification step", async () => {
  const { handler } = advanced as unknown as {
    handler: (input: unknown) => Promise<{structuredContent: {schoolVerification: string}}>;
  };
  const result = await handler({input: conferenceScenarios[0].input, resultDetail: "summary"});
  expect(result.structuredContent.schoolVerification).toContain("confirm how many credits count as full time");
  expect(JSON.stringify(result.structuredContent)).not.toContain("ayDenominatorVerified");
});
