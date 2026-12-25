import { describe, expect, it } from "vitest";
import { handleCalculateRequest } from "./api-calculate";
import { GRADE_LEVEL_DESCRIPTION, GRADE_LEVEL_GUIDE } from "./grade-guide";
import { runCanonicalV2 } from "./phase-b";
import { defaultInputs } from "./sor";
import { CalculateV2InputSchema } from "./sor-v2-contract";
import { spec } from "@/routes/api/public/v2/openapi[.]json";

const ID = "TYPED_LIMIT_NOT_USED";
function input(patch: Record<string, unknown>) {
  const x = defaultInputs();
  Object.assign(x, { gradeLevel: "g8", programLevel: "graduate", dependency: "independent", coa: 80000, annualNeed: 0, subStatutory: 0, unsubStatutory: 20500 }, patch);
  return x;
}
async function post(version: "v1" | "v2", body: unknown) {
  const res = await handleCalculateRequest(
    new Request(`https://example.test/api/public/${version}/calculate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    version,
  );
  expect(res.status).toBe(200);
  return res.json();
}
const ids = (r: { contract: { warnings: { id: string }[] } }) => r.contract.warnings.map((w) => w.id.replace(/[-_:][0-9A-F]+$/i, ""));

describe("student level guide", () => {
  it("covers all 14 codes with the limits the calculator uses", () => {
    const row = (code: string) => GRADE_LEVEL_GUIDE.find((r) => r.code === code)!;
    expect(GRADE_LEVEL_GUIDE).toHaveLength(14);
    for (const code of ["g8", "g9", "g12"]) expect(row(code).limit).toBe("$20,500");
    for (const code of ["g10", "g11", "g13"]) expect([row(code).limit, row(code).exceptionLimit]).toEqual(["$50,000", "$20,500"]);
    expect(row("g6").years).toBe("2025-26 only");
    expect(row("g1").limit).toBe("$5,500 dependent, $9,500 independent");
  });
  it("is in the API guide", () => {
    expect(spec.components.schemas.CalculateInput.properties.gradeLevel.description).toBe(GRADE_LEVEL_DESCRIPTION);
  });
});

describe("typed limit warning", () => {
  it("warns when a typed limit differs from the one used, and changes no amount", async () => {
    const typed = await post("v2", input({ unsubStatutory: 50000 }));
    const plain = await post("v2", input({}));
    const warning = typed.contract.warnings.find((w: { id: string }) => w.id.startsWith(ID));
    expect(warning.message).toContain("unsubStatutory 50000 was not used");
    expect(warning.message).toContain("Unsubsidized 20500");
    expect(typed.data).toEqual(plain.data);
    expect(typed.contract.authoritative).toBe(plain.contract.authoritative);
  });
  it("stays quiet for a matching limit, a zero placeholder, or an override", async () => {
    for (const patch of [{}, { unsubStatutory: 0 }, { unsubStatutory: 50000, overrideLimits: true }, { gradeLevel: "g10", unsubStatutory: 50000 }])
      expect(ids(await post("v2", input(patch))).filter((id: string) => id.startsWith(ID))).toEqual([]);
  });
  it("covers compare and advanced estimates too", () => {
    const run = runCanonicalV2(CalculateV2InputSchema.parse(input({ gradeLevel: "g10", unsubStatutory: 20500 })));
    expect(run.warnings.some((w) => w.id.startsWith(ID))).toBe(true);
  });
  it("leaves version 1 responses unchanged", async () => {
    expect((await post("v1", input({ unsubStatutory: 50000 }))).data).toEqual((await post("v1", input({}))).data);
  });
});
