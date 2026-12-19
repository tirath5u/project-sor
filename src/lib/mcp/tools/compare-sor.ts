import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { CalculateV2InputSchema } from "@/lib/sor-v2-contract";
import { compareCanonicalRuns, runCanonicalV2, type CanonicalV2Run } from "@/lib/phase-b";
import { ENGINE_VERSION, MCP_VERSION, POLICY_SNAPSHOT_DATE, RELEASE_ID } from "@/lib/sor.version";
import {
  heldLoanPeriodEstimate,
  publicCalculationReview,
  publicReviewReasons,
} from "@/lib/mcp/public-review";
import { calendarGate, type SORInputs } from "@/lib/sor";

function project(run: CanonicalV2Run) {
  const review = publicCalculationReview(run.normalized.engineInput as SORInputs, run.data);
  return {
    ...run,
    ...review,
    status: "calculated" as const,
    warnings: [...run.warnings, ...review.warnings],
  };
}

function publicSide({
  status,
  authoritative,
  data,
  warnings,
  normalized,
  termSplitOptions,
  gradPlusBasisConflict,
  termAllocationRequiresSchoolReview,
}: ReturnType<typeof project>) {
  return {
    status,
    authoritative,
    data,
    warnings,
    externalChecks: normalized.externalChecks,
    termSplitOptions,
    gradPlusBasisConflict,
    termAllocationRequiresSchoolReview,
  };
}

const InputSchema = z
  .object({
    left: CalculateV2InputSchema,
    right: CalculateV2InputSchema,
  })
  .strict();

export default defineTool({
  name: "compare_sor",
  title: "Compare two SOR scenarios",
  description:
    "Run two complete scenarios independently through the shared SOR engine and compare numeric results, term payouts, warnings, and authority status. Do not include student identifiers.",
  inputSchema: { left: CalculateV2InputSchema, right: CalculateV2InputSchema },
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  handler: async (rawInput) => {
    const parsed = InputSchema.safeParse(rawInput);
    if (!parsed.success) {
      const result = {
        status: "needs_input",
        canCalculate: false,
        missingInputs: [
          {
            field: "left/right",
            label: "Two complete scenarios",
            reason: "Comparison requires complete V2 inputs for both scenarios.",
            question: "Please provide complete left and right calculation inputs.",
          },
        ],
        validationIssues: parsed.error.issues,
      };
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result as Record<string, unknown>,
      };
    }

    const gate = calendarGate(parsed.data.left) ?? calendarGate(parsed.data.right);
    if (gate)
      return { content: [{ type: "text", text: JSON.stringify(gate) }], structuredContent: gate };
    const left = runCanonicalV2(parsed.data.left);
    const right = runCanonicalV2(parsed.data.right);
    const missingInputs = [
      ...left.normalized.missingRequiredInputs.map((item) => ({
        ...item,
        field: `left.${item.field}`,
      })),
      ...right.normalized.missingRequiredInputs.map((item) => ({
        ...item,
        field: `right.${item.field}`,
      })),
    ];
    if (missingInputs.length > 0) {
      const result = {
        status: "needs_input",
        canCalculate: false,
        missingInputs,
        nextQuestions: missingInputs.map((item) => item.question),
      };
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
        structuredContent: result as Record<string, unknown>,
      };
    }
    const reviewReasons = [
      ...publicReviewReasons(left.normalized.engineInput as SORInputs, left.normalized).map(
        (reason) => `Left: ${reason}`,
      ),
      ...publicReviewReasons(right.normalized.engineInput as SORInputs, right.normalized).map(
        (reason) => `Right: ${reason}`,
      ),
      ...(left.normalized.blocked
        ? left.normalized.warnings.map((reason) => `Left: ${reason}`)
        : []),
      ...(right.normalized.blocked
        ? right.normalized.warnings.map((reason) => `Right: ${reason}`)
        : []),
    ];
    if (left.normalized.blocked || right.normalized.blocked || reviewReasons.length > 0) {
      const result = {
        status: left.normalized.blocked || right.normalized.blocked ? "blocked" : "review_required",
        canCalculate: false,
        left: {
          data: heldLoanPeriodEstimate(
            left.normalized.engineInput as SORInputs,
            left.data,
            left.normalized,
          ),
        },
        right: {
          data: heldLoanPeriodEstimate(
            right.normalized.engineInput as SORInputs,
            right.data,
            right.normalized,
          ),
        },
        reviewReasons: [...new Set(reviewReasons)],
        meta: { engineVersion: ENGINE_VERSION, mcpVersion: MCP_VERSION, releaseId: RELEASE_ID },
      };
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
        structuredContent: result as Record<string, unknown>,
      };
    }
    const leftResult = project(left);
    const rightResult = project(right);
    const result = {
      status: "compared",
      canCalculate: true,
      left: publicSide(leftResult),
      right: publicSide(rightResult),
      comparison: compareCanonicalRuns(leftResult, rightResult),
      meta: {
        engineVersion: ENGINE_VERSION,
        mcpVersion: MCP_VERSION,
        policySnapshotDate: POLICY_SNAPSHOT_DATE,
        releaseId: RELEASE_ID,
        stateless: true,
      },
    };
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      structuredContent: result as Record<string, unknown>,
    };
  },
});
