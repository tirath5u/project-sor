import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { CalculateV2InputSchema } from "@/lib/sor-v2-contract";
import { runCanonicalV2 } from "@/lib/phase-b";
import { ENGINE_VERSION, MCP_VERSION, POLICY_SNAPSHOT_DATE, RELEASE_ID } from "@/lib/sor.version";
import {
  heldLoanPeriodEstimate,
  publicCalculationReview,
  publicReviewReasons,
} from "@/lib/mcp/public-review";
import { calendarGate, type SORInputs } from "@/lib/sor";

const InputSchema = z
  .object({
    input: CalculateV2InputSchema,
    resultDetail: z.enum(["summary", "detailed"]).optional().default("detailed"),
  })
  .strict();

export default defineTool({
  name: "advanced_student_estimate",
  title: "Run an advanced student estimate",
  description:
    "Run a complete institution-specific V2 scenario through the shared engine and return a student-readable gross estimate with stages, warnings, and external checks. This is decision support, not an award, and it is stateless.",
  inputSchema: {
    input: CalculateV2InputSchema,
    resultDetail: z.enum(["summary", "detailed"]).optional(),
  },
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
            field: "input",
            label: "Complete institution-specific input",
            reason:
              "The advanced estimate requires the complete V2 input shape so it does not invent school-specific facts.",
            question:
              "Please provide the institution-specific COA, OFA, need, term, and eligibility inputs.",
          },
        ],
        validationIssues: parsed.error.issues,
      };
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result as Record<string, unknown>,
      };
    }

    const gate = calendarGate(parsed.data.input);
    if (gate)
      return { content: [{ type: "text", text: JSON.stringify(gate) }], structuredContent: gate };
    const run = runCanonicalV2(parsed.data.input);
    if (run.normalized.missingRequiredInputs.length > 0) {
      const result = {
        status: "needs_input",
        canCalculate: false,
        missingInputs: run.normalized.missingRequiredInputs,
        nextQuestions: run.normalized.missingRequiredInputs.map((item) => item.question),
      };
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
        structuredContent: result as Record<string, unknown>,
      };
    }
    const reviewReasons = publicReviewReasons(
      run.normalized.engineInput as SORInputs,
      run.normalized,
    );
    if (run.normalized.blocked || reviewReasons.length > 0) {
      const result = {
        status: run.normalized.blocked ? "blocked" : "review_required",
        canCalculate: false,
        data: heldLoanPeriodEstimate(
          run.normalized.engineInput as SORInputs,
          run.data,
          run.normalized,
        ),
        reviewReasons: [...new Set([...run.normalized.warnings, ...reviewReasons])],
        contract: { authoritative: false },
        meta: { engineVersion: ENGINE_VERSION, mcpVersion: MCP_VERSION, releaseId: RELEASE_ID },
      };
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
        structuredContent: result as Record<string, unknown>,
      };
    }
    const singleTerm = parsed.data.input.loanPeriodScope === "singleTerm";
    const review = publicCalculationReview(run.normalized.engineInput as SORInputs, run.data);
    const estimates = singleTerm
      ? {
          estimatedLoanPeriodSub: run.data.reducedSub,
          estimatedLoanPeriodUnsub: run.data.reducedUnsub,
          estimatedLoanPeriodGradPlus: run.data.reducedGradPlus,
          estimatedLoanPeriodTotal:
            run.data.reducedSub + run.data.reducedUnsub + run.data.reducedGradPlus,
        }
      : {
          estimatedAnnualSub: run.data.reducedSub,
          estimatedAnnualUnsub: run.data.reducedUnsub,
          estimatedAnnualGradPlus: run.data.reducedGradPlus,
          estimatedAnnualTotal:
            run.data.reducedSub + run.data.reducedUnsub + run.data.reducedGradPlus,
        };
    const result = {
      status: "calculated",
      canCalculate: true,
      audience: "student-advanced",
      canUseForSchoolReview: run.authoritative,
      estimate: {
        sorPercent: run.data.sorPctRounded,
        amountScope: singleTerm ? "singleTermLoanPeriod" : "annualMultiTerm",
        ...estimates,
        grossBasis: true,
      },
      schoolVerification: "Ask your school to confirm how many credits count as full time for this academic year or loan period.",
      data:
        parsed.data.resultDetail === "detailed" || review.termAllocationRequiresSchoolReview
          ? run.data
          : undefined,
      termSplitOptions: review.termSplitOptions,
      gradPlusBasisConflict: review.gradPlusBasisConflict,
      contract: {
        authoritative: run.authoritative,
        calculationStatus: "calculated",
        termAllocationRequiresSchoolReview: review.termAllocationRequiresSchoolReview,
        policyDecision: run.policyDecision,
        eligibilityStages: run.data.calculationStages,
        warnings: [...run.warnings, ...review.warnings],
        externalChecks: run.normalized.externalChecks,
      },
      disclaimer:
        "This is decision support, not an award, approval, or guarantee. The school must verify all final eligibility and disbursement requirements.",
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
