import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import {
  activeKeys,
  calculateSORWithChildTerms,
  calendarGate,
  defaultInputs,
  TERM_ORDER,
  type SORInputs,
  type TermKey,
} from "@/lib/sor";
import {
  CalculateV2InputSchema,
  normalizeV2Input,
  awardReviewDecision,
  SubsidizedCapReasonSchema,
  toV2Warnings,
  v2PolicyDecision,
} from "@/lib/sor-v2-contract";
import {
  ENGINE_VERSION,
  MCP_VERSION,
  POLICY_YEAR,
  POLICY_SNAPSHOT_DATE,
  RELEASE_ID,
  SOURCE_COMMIT,
  SOURCE_COMMIT_STATUS,
  SOURCE_FINGERPRINT,
  DEPLOYMENT_MARKER,
} from "@/lib/sor.version";
import {
  heldLoanPeriodEstimate,
  publicCalculationReview,
  publicReviewReasons,
} from "@/lib/mcp/public-review";

const TermPatchSchema = z
  .object({
    key: z
      .enum(["term1", "term2", "term3", "term4", "summer1", "summer2", "winter1", "winter2"])
      .optional(),
    label: z.string().optional(),
    enabled: z.boolean().optional(),
    ftCredits: z.number().min(0).max(60).optional(),
    enrolledCredits: z.number().min(0).max(60).optional(),
    disbursed: z.boolean().optional(),
    actualCredits: z.number().min(0).max(60).nullable().optional(),
    paidSub: z.number().nullable().optional(),
    paidUnsub: z.number().nullable().optional(),
    refundSub: z.number().nullable().optional(),
    refundUnsub: z.number().nullable().optional(),
    coaCapSub: z.number().min(0).optional(),
    coaCapUnsub: z.number().min(0).optional(),
    paidGradPlus: z.number().nullable().optional(),
    refundGradPlus: z.number().nullable().optional(),
    coaCapGradPlus: z.number().min(0).optional(),
  })
  .strict();

const TermKeyEnum = z.enum([
  "term1",
  "term2",
  "term3",
  "term4",
  "summer1",
  "summer2",
  "winter1",
  "winter2",
]);
const STANDARD_TERMS = ["term1", "term2", "term3", "term4"] as const;
const ChildPaidGrossSchema = z
  .object({
    sub: z.number().min(0).nullable().optional(),
    unsub: z.number().min(0).nullable().optional(),
    gradPlus: z.number().min(0).nullable().optional(),
  })
  .strict();
const ChildTermSchema = z
  .object({
    credits: z.number().min(0).max(60),
    paidGross: ChildPaidGrossSchema.optional(),
  })
  .strict();
const ChildTermsSchema = z
  .object({
    count: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
    allocationMethod: z.enum(["byChildCredits", "equalAcrossActiveChildTerms"]),
    parents: z.record(TermKeyEnum, z.array(ChildTermSchema)),
  })
  .strict();
const InputSchema = {
  awardYear: z.enum(["2025-26", "2026-27"]).optional(),
  loanLimitException: z.boolean().optional(),
  programLevel: z.enum(["undergraduate", "graduate"]).optional(),
  gradeLevel: z
    .enum(["g0", "g1", "g2", "g3", "g4", "g5", "g6", "g7", "g8", "g9", "g10", "g11", "g12", "g13"])
    .optional(),
  dependency: z.enum(["dependent", "independent"]).optional(),
  parentPlusDenied: z.boolean().optional(),
  singleTermPaymentPeriod: TermKeyEnum.optional(),
  ayType: z.enum(["SAY", "BBAY1", "BBAY2", "BBAY3"]).optional(),
  calType: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
  calendarCategory: z
    .enum([
      "standardTerm",
      "nonstandardEqualNineWeeks",
      "nonstandardNonSE9W",
      "nonstandardNeedsReview",
      "nontermCreditHour",
      "clockHour",
      "subscription",
    ])
    .optional(),
  summerPosition: z.enum(["none", "trailer", "header"]).optional(),
  loanPeriodScope: z.enum(["annualMultiTerm", "singleTerm"]).optional(),
  numStandardTerms: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
  includeSummer1: z.boolean().optional(),
  includeSummer2: z.boolean().optional(),
  includeWinter1: z.boolean().optional(),
  includeWinter2: z.boolean().optional(),
  ayFtCredits: z.number().positive().max(200).optional(),
  annualNeed: z.number().min(0).optional(),
  loanPeriodNeed: z.number().min(0).nullable().optional(),
  subStatutory: z.number().min(0).optional(),
  unsubStatutory: z.number().min(0).optional(),
  coa: z.number().min(0).optional(),
  otherAid: z.number().min(0).optional(),
  requestedGradPlus: z.number().min(0).optional(),
  gradPlusBasis: z
    .enum(["faq", "handbook"])
    .optional()
    .describe(
      "Grad PLUS method for a reduced 2026-27 loan. Default faq (FAQ 19-20). Use handbook (Vol. 8 Ch. 4) only when the user or school names that method. Both amounts are still returned when they differ.",
    ),
  overrideLimits: z.boolean().optional(),
  distributionModel: z.enum(["equal", "proportional"]).optional(),
  applySubUnsubShift: z.boolean().optional(),
  applyDoubleReduction: z.literal(false).optional(),
  countLthtInAyPct: z.literal(true).optional(),
  viewMode: z.enum(["plan", "disbursement"]).optional(),
  terms: z.record(TermKeyEnum, TermPatchSchema).optional(),
  childTerms: ChildTermsSchema.optional(),
  feeSubUnsubPercent: z.number().min(0).max(100).optional(),
  feeGradPlusPercent: z.number().min(0).max(100).optional(),
  traditionalProrationApplies: z.boolean().optional(),
  ayDenominatorVerified: z.boolean().optional(),
  parentPlusEligibilityBasis: z
    .enum([
      "none",
      "adverseCreditDenied",
      "documentedExceptionalCircumstances",
      "otherOrUnverified",
    ])
    .optional(),
  parentPlusAggregateUsed: z.number().min(0).nullable().optional(),
  traditionalProrationStatus: z
    .enum(["notApplied", "shortProgram", "remainingPeriodShorterThanAcademicYear"])
    .optional(),
  ayDenominatorOverride: z.number().min(0).nullable().optional(),
  preSorCaps: z
    .object({
      enabled: z.boolean().optional(),
      sub: z.number().min(0).nullable().optional(),
      unsub: z.number().min(0).nullable().optional(),
      gradPlus: z.number().min(0).nullable().optional(),
      subReason: SubsidizedCapReasonSchema.optional(),
      totalStillAvailable: z.number().min(0).nullable().optional(),
    })
    .strict()
    .optional(),
  requestedSub: z.number().min(0).nullable().optional(),
  requestedUnsub: z.number().min(0).nullable().optional(),
  remainingAnnualSub: z.number().min(0).nullable().optional(),
  remainingAnnualUnsub: z.number().min(0).nullable().optional(),
  remainingAnnualCombined: z.number().min(0).nullable().optional(),
  remainingAggregateSub: z.number().min(0).nullable().optional(),
  remainingAggregateUnsub: z.number().min(0).nullable().optional(),
  remainingAggregateCombined: z.number().min(0).nullable().optional(),
  coaScope: z.enum(["academicYear", "singleTerm"]).optional(),
  detailLevel: z.enum(["compact", "detailed"]).optional(),
};

const RequiredField = z.object(InputSchema).strict();

const requiredFields: Array<{ field: string; label: string; reason: string; question: string }> = [
  {
    field: "calendarCategory",
    label: "Program calendar",
    reason:
      "Standard term, nonstandard term, nonterm, clock hour, and subscription programs have different SOR applicability.",
    question:
      "Is the program standard term, substantially equal nonstandard terms of at least nine weeks, another nonstandard calendar, nonterm credit hour, clock hour, or subscription based?",
  },
  {
    field: "awardYear",
    label: "Award Year",
    reason: "The SOR policy path is award-year specific.",
    question: "What Award Year is being evaluated?",
  },
  {
    field: "programLevel",
    label: "Program level",
    reason: "The loan-limit and eligibility path differs for undergraduate and graduate borrowers.",
    question: "Is this an undergraduate or graduate/professional borrower?",
  },
  {
    field: "gradeLevel",
    label: "Grade level",
    reason: "The initial annual Direct Loan limit depends on grade level.",
    question: "What grade-level code applies to the borrower?",
  },
  {
    field: "dependency",
    label: "Dependency status",
    reason: "Undergraduate annual limits depend on dependency status.",
    question: "Is the undergraduate borrower dependent or independent?",
  },
  {
    field: "loanPeriodScope",
    label: "Loan-period scope",
    reason: "Single-term and multi-term calculations have different starting points.",
    question: "Is this an annual/multi-term or Single-term loan period?",
  },
  {
    field: "ayType",
    label: "Academic-year type",
    reason: "The academic-year structure controls term scope.",
    question: "What academic-year type applies: SAY, BBAY1, BBAY2, or BBAY3?",
  },
  {
    field: "numStandardTerms",
    label: "Number of standard terms",
    reason: "The engine needs the active standard-term count.",
    question: "How many standard terms are in the evaluated loan period?",
  },
  {
    field: "ayFtCredits",
    label: "Full-time academic-year credits",
    reason: "The SOR percentage requires the institution's applicable denominator.",
    question:
      "What full-time credit denominator should be used for this academic year or loan period?",
  },
  {
    field: "annualNeed",
    label: "Annual financial need",
    reason: "Need can limit the initial maximum before SOR.",
    question: "What annual financial need should be used?",
  },
  {
    field: "coa",
    label: "Cost of attendance",
    reason: "COA can limit ordinary eligibility and is required for Grad PLUS sizing.",
    question: "What cost of attendance applies to the evaluated scope?",
  },
  {
    field: "otherAid",
    label: "Other financial assistance",
    reason: "OFA reduces the ordinary eligibility base.",
    question: "What other financial assistance must be subtracted?",
  },
  {
    field: "terms",
    label: "Term enrollment inputs",
    reason: "The SOR numerator and disbursement distribution require term-level credits.",
    question: "Please provide the active term enrollment and full-time credits.",
  },
];

function isPresent(input: Record<string, unknown>, field: string) {
  const value = input[field];
  return value !== undefined && value !== null;
}

function getMissingInputs(input: Record<string, unknown>) {
  const missing = requiredFields.filter((item) => !isPresent(input, item.field));
  if (input.loanPeriodScope === "singleTerm" && !isPresent(input, "singleTermPaymentPeriod")) {
    missing.push({
      field: "singleTermPaymentPeriod",
      label: "Single-term payment period",
      reason:
        "A true one-term loan needs its payment period identified separately from the academic-year structure.",
      question: "Which term is covered by this single-term loan?",
    });
  }
  if (input.loanPeriodScope === "singleTerm" && typeof input.singleTermPaymentPeriod === "string") {
    const terms = input.terms as Record<string, Record<string, unknown>> | undefined;
    const selectedTerm = terms?.[input.singleTermPaymentPeriod];
    if (!selectedTerm) {
      missing.push({
        field: `terms.${input.singleTermPaymentPeriod}`,
        label: "Selected payment-period enrollment",
        reason: "The selected period needs its own full-time and enrolled credits.",
        question: `What are the full-time and enrolled credits for ${input.singleTermPaymentPeriod}?`,
      });
    } else {
      if (!isPresent(selectedTerm, "ftCredits"))
        missing.push({
          field: `terms.${input.singleTermPaymentPeriod}.ftCredits`,
          label: "Selected full-time credits",
          reason: "The selected period needs its full-time threshold.",
          question: `What is the full-time credit value for ${input.singleTermPaymentPeriod}?`,
        });
      if (!isPresent(selectedTerm, "enrolledCredits"))
        missing.push({
          field: `terms.${input.singleTermPaymentPeriod}.enrolledCredits`,
          label: "Selected enrolled credits",
          reason: "The selected period needs its enrolled credits.",
          question: `How many credits is the borrower enrolled in for ${input.singleTermPaymentPeriod}?`,
        });
    }
  }
  if (
    input.parentPlusEligibilityBasis === "adverseCreditDenied" &&
    input.dependency === "dependent" &&
    input.awardYear === "2026-27" &&
    input.loanLimitException !== true &&
    !isPresent(input, "parentPlusAggregateUsed")
  ) {
    missing.push({
      field: "parentPlusAggregateUsed",
      label: "Parent PLUS aggregate used",
      reason:
        "Additional dependent Unsub eligibility ends when the Parent PLUS aggregate is exhausted.",
      question:
        "How much has the parent already borrowed against the $65,000 Parent PLUS aggregate?",
    });
  }
  const terms = input.terms as Record<string, Record<string, unknown>> | undefined;
  const count = typeof input.numStandardTerms === "number" ? input.numStandardTerms : 0;
  if (terms && count > 0) {
    for (const key of STANDARD_TERMS.slice(0, count)) {
      const term = terms[key];
      if (!term) {
        missing.push({
          field: `terms.${key}`,
          label: `${key} enrollment`,
          reason: "Each active term needs enrollment inputs.",
          question: `What are the full-time and enrolled credits for ${key}?`,
        });
      } else {
        if (!isPresent(term, "ftCredits"))
          missing.push({
            field: `terms.${key}.ftCredits`,
            label: `${key} full-time credits`,
            reason: "The term eligibility threshold needs the term full-time value.",
            question: `What is the full-time credit value for ${key}?`,
          });
        if (!isPresent(term, "enrolledCredits"))
          missing.push({
            field: `terms.${key}.enrolledCredits`,
            label: `${key} enrolled credits`,
            reason: "The SOR numerator and term eligibility need enrolled credits.",
            question: `How many credits is the borrower enrolled in for ${key}?`,
          });
        if (
          input.viewMode === "disbursement" &&
          term.disbursed === true &&
          !isPresent(term, "actualCredits")
        )
          missing.push({
            field: `terms.${key}.actualCredits`,
            label: `${key} actual credits`,
            reason:
              "The already-paid term still contributes its actual credits to the annual SOR percentage.",
            question: `How many Title IV-countable credits did the student actually attend in ${key}?`,
          });
      }
    }
  }
  return missing;
}

function deriveAcademicYearCredits(
  input: z.infer<typeof RequiredField>,
  merged: SORInputs,
): number | undefined {
  if (!input.numStandardTerms || !input.terms) return undefined;
  const configuredTerms: TermKey[] = [
    ...STANDARD_TERMS.slice(0, input.numStandardTerms),
    ...(input.includeSummer1 ? ["summer1" as const] : []),
    ...(input.includeSummer2 ? ["summer2" as const] : []),
    ...(input.includeWinter1 ? ["winter1" as const] : []),
    ...(input.includeWinter2 ? ["winter2" as const] : []),
  ];
  if (configuredTerms.some((key) => !input.terms?.[key])) return undefined;
  // Never sum full-time credits supplied by the merge defaults.
  let total = 0;
  for (const key of activeKeys(merged)) {
    const ft = input.terms[key]?.ftCredits;
    if (ft === undefined || ft <= 0) return undefined;
    total += ft;
  }
  return total > 0 && total <= 200 ? total : undefined;
}

function explanation(data: Record<string, unknown>) {
  return {
    summary:
      "This result was calculated by the shared Project SOR engine. Gross amounts determine eligibility; net amounts display estimated proceeds after fees. Verify remaining aggregate eligibility and institution-specific packaging checks separately.",
    calculationStages: data.calculationStages ?? [],
    warnings: data.warnings ?? [],
    appliedRuleIds: [
      "SOR-APPLICABILITY",
      "SOR-INITIAL-MAXIMUM",
      "SOR-ENROLLMENT-PERCENTAGE",
      "SOR-DISTRIBUTION",
      "SOR-GROSS-NET",
    ],
    modeledInputs: data.modeledInputs ?? [],
    notModeledChecks: Array.from(
      new Set([
        ...(Array.isArray(data.notModeledChecks) ? data.notModeledChecks : []),
        "Institution-verified remaining eligibility and loan history",
      ]),
    ),
    citations: [
      "https://fsapartners.ed.gov/more-info/important-dates/2026/06/10/live-webinar-schedule-reductions/loan-limits",
      "https://fsapartners.ed.gov/sites/default/files/2026-08/FAQReducingAnnualLoanLimitsLessthanFullTimeEnrollment.pdf",
    ],
  };
}

export default defineTool({
  name: "calculate_sor",
  title: "Calculate Schedule of Reductions",
  description:
    "Calculate the reduced annual Direct Loan limit for less-than-full-time enrollment (Schedule of Reductions) with source-backed rules. Returns a status first: calculated, needs_input, not_required, review_required, or blocked. When calculated, returns the rounded percentage, reduced Sub, Unsub, and Grad PLUS, gross term payouts, and unavailable amounts for terms below half time. When termSplitOptions is present, show the two one-dollar placements and ask the school which to use. When the Grad PLUS methods differ, show both annual estimates (FAQ first, Handbook alternate); the modeled Grad PLUS payouts use the FAQ estimate. A review-required single-term estimate is not a payout. Do not ask graduates for dependency status. If full-time credits are provided for every active term, omit the academic-year full-time total unless the school supplied a different total. Ask for other missing facts without guessing. paidSub and paidUnsub are prior paid history, not the calculated payout. Use detailLevel=detailed for each calculation stage with its rule.",
  inputSchema: InputSchema,
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  handler: async (rawInput) => {
    const input = rawInput as Record<string, unknown>;
    const parse = RequiredField.safeParse(input);
    if (!parse.success) {
      const result = {
        status: "needs_input",
        canCalculate: false,
        missingInputs: [
          {
            field: "request",
            label: "Calculation request",
            reason: "The request contains invalid or unsupported fields.",
            question:
              "Remove identifying or unsupported fields and correct the highlighted values before trying again.",
          },
        ],
        validationIssues: parse.error.issues,
      };
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result as Record<string, unknown>,
      };
    }

    const base = defaultInputs();
    const { detailLevel, ...calculationInput } = parse.data;
    const merged: SORInputs = {
      ...base,
      ...(calculationInput as Partial<SORInputs>),
      terms: { ...base.terms },
    };
    if (input.calendarCategory && input.calType === undefined) {
      merged.calType =
        input.calendarCategory === "standardTerm"
          ? 1
          : input.calendarCategory === "nonstandardEqualNineWeeks" ||
              input.calendarCategory === "nonstandardNonSE9W" ||
              input.calendarCategory === "nonstandardNeedsReview"
            ? 3
            : 4;
    }
    if (input.terms) {
      for (const [key, termPatch] of Object.entries(input.terms as Record<string, unknown>)) {
        const term = merged.terms[key as TermKey];
        if (term && termPatch && typeof termPatch === "object") {
          const { label: _callerLabel, ...safePatch } = termPatch as Partial<typeof term>;
          merged.terms[key as TermKey] = { ...term, ...safePatch };
        }
      }
    }
    for (const key of TERM_ORDER) if (!merged.terms[key]) merged.terms[key] = base.terms[key];

    const dependency =
      calculationInput.programLevel === "graduate" ? "independent" : calculationInput.dependency;
    const ayFtCredits =
      calculationInput.ayFtCredits ??
      (calculationInput.ayDenominatorOverride && calculationInput.ayDenominatorOverride > 0
        ? calculationInput.ayDenominatorOverride
        : deriveAcademicYearCredits(calculationInput, merged));
    const missingInputs = getMissingInputs({ ...calculationInput, dependency, ayFtCredits });
    if (missingInputs.length > 0) {
      const result = {
        status: "needs_input",
        canCalculate: false,
        missingInputs,
        nextQuestions: missingInputs.slice(0, 3).map((item) => item.question),
        engineVersion: ENGINE_VERSION,
        mcpVersion: MCP_VERSION,
        releaseId: RELEASE_ID,
      };
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result as Record<string, unknown>,
      };
    }
    if (dependency !== undefined) merged.dependency = dependency;
    if (ayFtCredits !== undefined) merged.ayFtCredits = ayFtCredits;

    const parsed = CalculateV2InputSchema.safeParse(merged);
    if (!parsed.success) {
      const result = {
        status: "needs_input",
        canCalculate: false,
        missingInputs: parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          label: issue.path.join("."),
          reason: issue.message,
          question: `Please provide a valid value for ${issue.path.join(".")}.`,
        })),
        engineVersion: ENGINE_VERSION,
        mcpVersion: MCP_VERSION,
        releaseId: RELEASE_ID,
      };
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result as Record<string, unknown>,
      };
    }

    try {
      const calendar = calendarGate(parsed.data);
      if (
        calendar &&
        parsed.data.calendarCategory &&
        parsed.data.calendarCategory !== "standardTerm"
      ) {
        return {
          content: [{ type: "text", text: JSON.stringify(calendar) }],
          structuredContent: calendar,
        };
      }
      const normalized = normalizeV2Input(parsed.data);
      if (normalized.awardReviewReasons.length) {
        const result = awardReviewDecision(normalized.awardReviewReasons);
        return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result };
      }
      if (normalized.missingRequiredInputs.length > 0) {
        const result = {
          status: "needs_input",
          canCalculate: false,
          missingInputs: normalized.missingRequiredInputs,
          nextQuestions: normalized.missingRequiredInputs.map((item) => item.question),
          meta: { engineVersion: ENGINE_VERSION, mcpVersion: MCP_VERSION, releaseId: RELEASE_ID },
        };
        return {
          content: [{ type: "text", text: JSON.stringify(result) }],
          structuredContent: result as Record<string, unknown>,
        };
      }
      if (calendar)
        return {
          content: [{ type: "text", text: JSON.stringify(calendar) }],
          structuredContent: calendar,
        };
      const calculated = calculateSORWithChildTerms(normalized.engineInput as SORInputs);
      const data = calculated as unknown as Record<string, unknown>;
      const reviewReasons = publicReviewReasons(normalized.engineInput as SORInputs, normalized);
      const meta = {
        engineVersion: ENGINE_VERSION,
        mcpVersion: MCP_VERSION,
        policyYear: parsed.data.awardYear ?? POLICY_YEAR,
        policySnapshotDate: POLICY_SNAPSHOT_DATE,
        sourceCommit: SOURCE_COMMIT,
        sourceCommitStatus: SOURCE_COMMIT_STATUS,
        sourceFingerprint: SOURCE_FINGERPRINT,
        deploymentMarker: DEPLOYMENT_MARKER,
        releaseId: RELEASE_ID,
        sourceSet: ["psr-001", "psr-009", "psr-011", "psr-012"],
      };
      if (normalized.blocked || reviewReasons.length > 0) {
        const result = {
          status: normalized.blocked ? "blocked" : "review_required",
          canCalculate: false,
          reviewReasons: [...new Set([...normalized.warnings, ...reviewReasons])],
          data: heldLoanPeriodEstimate(normalized.engineInput as SORInputs, calculated, normalized),
          nextQuestions: [
            "Please have the financial aid office review the listed facts before using a dollar amount.",
          ],
          meta,
          contract: {
            calculationStatus: normalized.blocked ? "blocked" : "review_required",
            authoritative: false,
          },
        };
        return {
          content: [{ type: "text", text: JSON.stringify(result) }],
          structuredContent: result as Record<string, unknown>,
        };
      }
      const review = publicCalculationReview(normalized.engineInput as SORInputs, calculated);
      const { authoritative } = review;
      const grossTermPayouts = (
        data.termResults as Array<{
          key: string;
          label: string;
          finalSub: number;
          finalUnsub: number;
          finalGradPlus: number;
        }>
      ).map(({ key, label, finalSub, finalUnsub, finalGradPlus }) => ({
        key,
        label,
        subsidized: finalSub,
        unsubsidized: finalUnsub,
        gradPlus: finalGradPlus,
      }));
      const result = {
        status: "calculated",
        canCalculate: true,
        termSplitOptions: review.termSplitOptions,
        gradPlusBasisConflict: review.gradPlusBasisConflict,
        data:
          detailLevel === "detailed"
            ? { ...data, grossTermPayouts }
            : {
                sorPctRounded: data.sorPctRounded,
                reducedSub: data.reducedSub,
                reducedUnsub: data.reducedUnsub,
                reducedGradPlus: data.reducedGradPlus,
                gradPlusBasisConflict: review.gradPlusBasisConflict,
                grossTermPayouts,
                unavailableSub: data.unavailableSub,
                unavailableUnsub: data.unavailableUnsub,
                unavailableGradPlus: data.unavailableGradPlus,
                termResults: data.termResults,
              },
        meta,
        contract: {
          calculationStatus: "calculated",
          authoritative,
          termAllocationRequiresSchoolReview: review.termAllocationRequiresSchoolReview,
          policyDecision: v2PolicyDecision(data, authoritative),
          ...(detailLevel === "detailed"
            ? {
                eligibilityStages: data.calculationStages ?? [],
                modeledInputs: data.modeledInputs ?? [],
              }
            : {}),
          externalChecks: normalized.externalChecks,
          warnings: [
            ...toV2Warnings(
              [
                ...(Array.isArray(data.warnings) ? (data.warnings as string[]) : []),
                ...normalized.warnings,
              ],
              normalized.externalChecks,
            ),
            ...review.warnings,
          ],
        },
        explanation:
          detailLevel === "detailed"
            ? explanation(data)
            : {
                summary: explanation(data).summary,
                citations: explanation(data).citations,
              },
      };
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
        structuredContent: result as Record<string, unknown>,
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Engine error: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
});
