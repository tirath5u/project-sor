import { z } from "zod";
import { constrainedBases, hasHistoricalActivity, resolveCaps, type SORInputs, type LoanConstraints } from "./sor";
import { CalculateInputSchema, type CalculateInput } from "./sor.schema";
import {
  LoanLimitExceptionEvidenceSchema,
  ProfessionalClassificationSchema,
  ProgramContinuitySchema,
  triageLoanLimitException,
  type LleTriageResult,
} from "./student-lle";

export const ParentPlusEligibilityBasisSchema = z.enum([
  "none",
  "adverseCreditDenied",
  "documentedExceptionalCircumstances",
  "otherOrUnverified",
]);

export const TraditionalProrationStatusSchema = z.enum([
  "notApplied",
  "shortProgram",
  "remainingPeriodShorterThanAcademicYear",
]);

const NullableMoneySchema = z.number().finite().min(0).nullable().optional();
export const SubsidizedCapReasonSchema = z.enum([
  "subsidizedAggregate", "priorAcademicYearBorrowing", "schoolSubsidizedOnly", "schoolCombined", "multiple",
]);

export const V2StructuredFieldsSchema = z
  .object({
    parentPlusEligibilityBasis: ParentPlusEligibilityBasisSchema.optional(),
    parentPlusAggregateUsed: z.number().finite().min(0).nullable().optional(),
    traditionalProrationStatus: TraditionalProrationStatusSchema.optional(),
    ayDenominatorOverride: z.number().finite().min(0).nullable().optional(),
    preSorCaps: z
      .object({
        enabled: z.boolean().optional(),
        sub: NullableMoneySchema,
        unsub: NullableMoneySchema,
        gradPlus: NullableMoneySchema,
        subReason: SubsidizedCapReasonSchema.optional(),
        totalStillAvailable: NullableMoneySchema,
      })
      .strict()
      .optional(),
    requestedSub: NullableMoneySchema,
    requestedUnsub: NullableMoneySchema,
    remainingAnnualSub: NullableMoneySchema,
    remainingAnnualUnsub: NullableMoneySchema,
    remainingAnnualCombined: NullableMoneySchema,
    remainingAggregateSub: NullableMoneySchema,
    remainingAggregateUnsub: NullableMoneySchema,
    remainingAggregateCombined: NullableMoneySchema,
    coaScope: z.enum(["academicYear", "singleTerm"]).optional(),
    loanPeriodNeed: NullableMoneySchema,
    // Student-facing exception triage inputs. These are self-reported review
    // signals. They never become the authoritative `loanLimitException` engine
    // input on their own.
    loanLimitExceptionEvidence: LoanLimitExceptionEvidenceSchema.optional(),
    programContinuity: ProgramContinuitySchema.optional(),
    professionalClassification: ProfessionalClassificationSchema.optional(),
    studentDisclosureAcknowledged: z.boolean().optional(),
  })
  .strict();

/**
 * V2 keeps the V1 calculation fields for compatibility while adding explicit
 * structured fields. The normalizer below is the only place where those
 * fields are translated into legacy engine inputs.
 */
export const CalculateV2InputSchema = CalculateInputSchema.extend(
  V2StructuredFieldsSchema.shape,
).strict();

export type CalculateV2Input = z.infer<typeof CalculateV2InputSchema>;
export type V2StructuredFields = z.infer<typeof V2StructuredFieldsSchema>;

export interface V2Normalization {
  engineInput: CalculateInput & Pick<SORInputs, "constraints" | "parentPlusExceptional" | "loanPeriodNeed">;
  structured: V2StructuredFields;
  externalChecks: string[];
  warnings: string[];
  blocked: boolean;
  awardReviewReasons: string[];
  missingRequiredInputs: Array<{ field: string; question: string }>;
  /**
   * Present only when the caller supplied student triage inputs. Consumers must
   * render this instead of inferring eligibility from the numeric result.
   */
  loanLimitExceptionTriage?: LleTriageResult;
}

function addExternal(checks: string[], check: string) {
  if (!checks.includes(check)) checks.push(check);
}

/**
 * Normalize V2 once for REST and MCP. Fields that the current shared engine
 * cannot apply are retained in the response as explicit external checks.
 * They are never silently ignored or converted to zero.
 */
export function normalizeV2Input(input: CalculateV2Input): V2Normalization {
  const {
    parentPlusEligibilityBasis,
    parentPlusAggregateUsed,
    traditionalProrationStatus,
    ayDenominatorOverride,
    preSorCaps,
    requestedSub,
    requestedUnsub,
    remainingAnnualSub,
    remainingAnnualUnsub,
    remainingAnnualCombined,
    remainingAggregateSub,
    remainingAggregateUnsub,
    remainingAggregateCombined,
    coaScope,
    loanPeriodNeed,
    loanLimitExceptionEvidence,
    programContinuity,
    professionalClassification,
    studentDisclosureAcknowledged,
    ...legacyFields
  } = input;

  const engineInput: V2Normalization["engineInput"] = { ...legacyFields } as CalculateInput;
  const structured: V2StructuredFields = {
    parentPlusEligibilityBasis,
    parentPlusAggregateUsed,
    traditionalProrationStatus,
    ayDenominatorOverride,
    preSorCaps,
    requestedSub,
    requestedUnsub,
    remainingAnnualSub,
    remainingAnnualUnsub,
    remainingAnnualCombined,
    remainingAggregateSub,
    remainingAggregateUnsub,
    remainingAggregateCombined,
    coaScope,
    loanPeriodNeed,
    loanLimitExceptionEvidence,
    programContinuity,
    professionalClassification,
    studentDisclosureAcknowledged,
  };
  const externalChecks: string[] = [];
  const warnings: string[] = [];
  const awardReviewReasons: string[] = [];
  const missingRequiredInputs: Array<{ field: string; question: string }> = [];
  let blocked = false;
  if (loanPeriodNeed != null) {
    if (input.loanPeriodScope === "singleTerm") engineInput.loanPeriodNeed = loanPeriodNeed;
    else awardReviewReasons.push("Loan-period need is only applicable to a single-term loan. Enter annual need for an annual loan.");
  }

  if ((input.calType === 3 || input.calType === 4)
    && (!input.calendarCategory || input.calendarCategory === "standardTerm")) {
    missingRequiredInputs.push({
      field: "calendarCategory",
      question: "Is this a substantially equal nonstandard term of at least nine weeks, a nonterm credit-hour program, a clock-hour program, subscription, or another calendar needing school review?",
    });
  }
  if (input.calType <= 2 && input.calendarCategory
    && input.calendarCategory !== "standardTerm") {
    missingRequiredInputs.push({
      field: "calendarCategory",
      question: "The calendar code is standard term, but the selected category is not. Which program calendar is correct?",
    });
  }
  if (input.calType === 3 && input.calendarCategory
    && !["nonstandardEqualNineWeeks", "nonstandardNonSE9W", "nonstandardNeedsReview"].includes(input.calendarCategory)) {
    missingRequiredInputs.push({
      field: "calendarCategory",
      question: "The calendar code is nonstandard term, but the selected category differs. Which program calendar is correct?",
    });
  }
  if (input.calType === 4 && input.calendarCategory
    && !["nontermCreditHour", "clockHour", "subscription"].includes(input.calendarCategory)) {
    missingRequiredInputs.push({
      field: "calendarCategory",
      question: "The calendar code is nonterm or subscription, but the selected category differs. Which program calendar is correct?",
    });
  }
  if (input.calendarCategory === "nonstandardNonSE9W" || input.ayType === "BBAY3") {
    blocked = true;
    warnings.push(input.calendarCategory === "nonstandardNonSE9W" && input.ayType === "BBAY3"
      ? "SOR is not required for non-SE9W terms on BBAY 3."
      : "Review the calendar and academic year type.");
  }
  if (input.calendarCategory === "nonstandardNeedsReview" || input.calendarCategory === "subscription") {
    blocked = true;
    warnings.push("The selected calendar category requires a school policy review before this result can be used for awarding.");
  }
  if (input.calendarCategory === "nontermCreditHour" || input.calendarCategory === "clockHour") {
    blocked = true;
    warnings.push("Schedule of Reductions does not apply to this calendar; do not use the numeric result as an award amount.");
  }

  if (input.loanPeriodScope === "singleTerm" && !input.singleTermPaymentPeriod) {
    missingRequiredInputs.push({
      field: "singleTermPaymentPeriod",
      question: "Which enabled term is this one-term loan for?",
    });
  }
  if (input.loanPeriodScope === "singleTerm" && input.singleTermPaymentPeriod) {
    const selected = input.singleTermPaymentPeriod;
    const standardIndex = ["term1", "term2", "term3", "term4"].indexOf(selected);
    const enabledBySetup = standardIndex >= 0
      ? standardIndex < input.numStandardTerms
      : selected === "summer1" ? input.includeSummer1
      : selected === "summer2" ? input.includeSummer2
      : selected === "winter1" ? input.includeWinter1 : input.includeWinter2;
    if (!enabledBySetup || !input.terms[selected]?.enabled) {
      missingRequiredInputs.push({
        field: "singleTermPaymentPeriod",
        question: "Which enabled term is this one-term loan for? The selected term is not active in the academic-year setup.",
      });
    }
  }
  if (input.viewMode === "disbursement") {
    for (const [key, term] of Object.entries(input.terms)) {
      if (hasHistoricalActivity(term)
        && term.actualCredits === null) {
        missingRequiredInputs.push({
          field: `terms.${key}.actualCredits`,
          question: `How many Title IV-countable credits did the student actually take in ${term.label}?`,
        });
      }
    }
  }

  if (traditionalProrationStatus) {
    const applies = traditionalProrationStatus !== "notApplied";
    if (
      input.traditionalProrationApplies !== undefined &&
      input.traditionalProrationApplies !== applies
    ) {
      warnings.push(
        "Traditional proration fields conflict. Resolve the structured status before relying on the result.",
      );
      blocked = true;
    }
    engineInput.traditionalProrationApplies = applies;
  }

  if (ayDenominatorOverride !== undefined && ayDenominatorOverride !== null) {
    if (ayDenominatorOverride > 0) {
      engineInput.ayFtCredits = ayDenominatorOverride;
      engineInput.ayDenominatorVerified = true;
    } else {
      warnings.push(
        "AY denominator override is zero. The engine retains its derived denominator and requires institutional verification.",
      );
      addExternal(
        externalChecks,
        "Verify the derived AY denominator against the institution's published academic-year definition.",
      );
    }
  }

  if (parentPlusEligibilityBasis !== undefined) {
    // These are separate documented bases, even though both can qualify for additional Unsubsidized.
    engineInput.parentPlusDenied = parentPlusEligibilityBasis === "adverseCreditDenied";
    engineInput.parentPlusExceptional = parentPlusEligibilityBasis === "documentedExceptionalCircumstances";
  }
  engineInput.parentPlusAggregateUsed = parentPlusAggregateUsed ?? null;
  if ((engineInput.parentPlusDenied || engineInput.parentPlusExceptional)
    && input.programLevel === "undergraduate" && input.dependency === "dependent"
    && input.awardYear !== "2025-26" && input.loanLimitException !== true) {
    if (parentPlusAggregateUsed === null || parentPlusAggregateUsed === undefined) {
      warnings.push(
        "Parent PLUS aggregate usage is missing for the additional Unsubsidized calculation.",
      );
      addExternal(externalChecks, "Provide school-validated Parent PLUS aggregate used before calculating the additional dependent Unsubsidized amount.");
      missingRequiredInputs.push({
        field: "parentPlusAggregateUsed",
        question: "What Parent PLUS aggregate amount has the parent already used? Please use the school's verified record.",
      });
    }
    if (engineInput.parentPlusExceptional && (parentPlusAggregateUsed ?? 0) >= 65000) {
      addExternal(externalChecks, "No additional Unsubsidized is modeled at the Parent PLUS aggregate limit. ED has not addressed whether a separate documented exceptional circumstance still qualifies; confirm with the school.");
    }
  }

  const active = preSorCaps?.enabled ? preSorCaps : undefined;
  const useProration = engineInput.traditionalProrationApplies === true;
  if (useProration && (blocked || input.programLevel !== "undergraduate" || active?.sub == null || active.unsub == null)) {
    awardReviewReasons.push("Confirm traditional undergraduate proration and enter both school-calculated prorated limits before using any dollar amount.");
  }
  if (remainingAnnualSub != null && remainingAnnualCombined == null) {
    awardReviewReasons.push("Enter the school-verified total Subsidized plus Unsubsidized still available this academic year.");
  }
  if (active && !useProration) {
    if (active.sub != null && !active.subReason)
      awardReviewReasons.push("Why is Subsidized limited? Provide the reason for the cap.");
    if (active.subReason && ["priorAcademicYearBorrowing", "schoolCombined", "multiple"].includes(active.subReason)
      && active.totalStillAvailable == null) {
      awardReviewReasons.push("Enter total Subsidized plus Unsubsidized still available for this cap.");
    }
    if (active.subReason === "schoolSubsidizedOnly") {
      warnings.push("Shifting a school Subsidized-only cap to Unsubsidized is inferred; ED has not addressed this. Confirm with the school.");
    }
    if (active.subReason && ["priorAcademicYearBorrowing", "schoolCombined", "multiple"].includes(active.subReason)) {
      warnings.push("Confirm with the school how much combined Subsidized and Unsubsidized eligibility is still available.");
    }
    if (active.subReason === "subsidizedAggregate" && active.totalStillAvailable == null) {
      warnings.push("Enter the combined amount still available if close to the combined aggregate limit.");
    }
  }
  if (input.loanPeriodScope === "singleTerm" && input.singleTermPaymentPeriod
    && Object.entries(input.terms).some(([key, term]) => key !== input.singleTermPaymentPeriod && hasHistoricalActivity(term))) {
    awardReviewReasons.push("Previous disbursements outside this single-term loan must be reviewed separately. Use the workbook Withdrawal and Return sheet or confirm remaining eligibility with the school.");
  }
  function minimum(...amounts: Array<number | null | undefined>) {
    const values = amounts.filter((value): value is number => value != null);
    return values.length ? Math.min(...values) : undefined;
  }
  const reallocate = remainingAggregateSub != null || remainingAnnualSub != null
    || active?.subReason !== undefined || active?.totalStillAvailable != null;
  const limits: LoanConstraints = {
    sub: minimum(active?.sub, remainingAnnualSub, remainingAggregateSub),
    unsub: minimum(active?.unsub, remainingAnnualUnsub, remainingAggregateUnsub),
    combined: minimum(active?.totalStillAvailable, remainingAnnualCombined, remainingAggregateCombined),
    reallocateSubRoom: reallocate ? true : undefined,
    gradPlus: active?.gradPlus ?? undefined,
    requestedSub: requestedSub ?? undefined,
    requestedUnsub: requestedUnsub ?? undefined,
  };
  if (Object.values(limits).some(value => value !== undefined)) {
    engineInput.constraints = limits;
  }

  if (coaScope === "singleTerm" && input.loanPeriodScope !== "singleTerm") {
    blocked = true;
    warnings.push(
      "COA scope is single-term but loanPeriodScope is not single-term. Resolve the scope before relying on Grad PLUS sizing.",
    );
  }

  // Student Loan Limit Exception triage.
  //
  // Self-reported facts are triage signals only. The authoritative engine input
  // stays whatever the caller supplied as `loanLimitException`, which is the
  // same school-confirmed field the staff calculator uses. The one direction we
  // do act on is protective: a reported conflict suppresses a modeled Grad PLUS
  // result rather than letting a disputed status drive a dollar figure.
  const hasStudentTriageInput =
    loanLimitExceptionEvidence !== undefined ||
    programContinuity !== undefined ||
    professionalClassification !== undefined;

  let loanLimitExceptionTriage: LleTriageResult | undefined;
  if (hasStudentTriageInput) {
    if (loanLimitExceptionEvidence === "school_record_conflict" && engineInput.loanLimitException) {
      engineInput.loanLimitException = false;
      // Suppress only the disputed Grad PLUS lane, not the Sub and Unsub estimate.
      warnings.push(
        "A Loan Limit Exception record disagreement was reported, so no Grad PLUS amount is modeled until the school and COD resolve the status.",
      );
    }

    loanLimitExceptionTriage = triageLoanLimitException({
      programContinuity,
      loanLimitExceptionEvidence,
      professionalClassification,
      schoolConfirmedLoanLimitException: engineInput.loanLimitException === true,
      hasSchoolProvidedCoaAndOfa:
        typeof input.coa === "number" && input.coa > 0 && typeof input.otherAid === "number",
    });

    for (const check of loanLimitExceptionTriage.externalChecks) addExternal(externalChecks, check);
    addExternal(
      externalChecks,
      "Loan Limit Exception triage is based on self-reported facts and is never an eligibility determination.",
    );

    if (loanLimitExceptionEvidence === "student_reported_y" && !engineInput.loanLimitException) {
      addExternal(
        externalChecks,
        "A student-reported exception flag of Y is not used as a calculation input. Grad PLUS is modeled only from a school-confirmed exception status.",
      );
    }
    if (studentDisclosureAcknowledged !== true) {
      warnings.push(
        "Student disclosure has not been acknowledged. The advanced student result must not be presented until it is.",
      );
    }
  }

  if (limits.combined !== undefined &&
      constrainedBases(engineInput as SORInputs, input.loanPeriodScope === "singleTerm").unresolved) {
    missingRequiredInputs.push({
      field: "preSorCaps",
      question: "How much of the combined remaining limit is available for each loan? Enter school-verified Subsidized and Unsubsidized caps before reduction.",
    });
  }
  return {
    engineInput,
    structured,
    externalChecks,
    warnings,
    blocked,
    awardReviewReasons,
    missingRequiredInputs,
    loanLimitExceptionTriage,
  };
}

/**
 * Typed limits are used only with overrideLimits. Say so when they differ from the limit used,
 * so a caller never mistakes the grade-level limit for its own. Zero reads as "not typed".
 */
export function ignoredLimitWarnings(input: CalculateV2Input, engineInput: V2Normalization["engineInput"]): string[] {
  if (input.overrideLimits) return [];
  const used = resolveCaps(engineInput as unknown as SORInputs);
  const ignored = [
    input.subStatutory > 0 && input.subStatutory !== used.sub ? `subStatutory ${input.subStatutory}` : "",
    input.unsubStatutory > 0 && input.unsubStatutory !== used.unsub ? `unsubStatutory ${input.unsubStatutory}` : "",
  ].filter(Boolean);
  if (!ignored.length) return [];
  return [
    `${ignored.join(" and ")} ${ignored.length > 1 ? "were" : "was"} not used. The limits come from gradeLevel ${input.gradeLevel}: Subsidized ${used.sub}, Unsubsidized ${used.unsub}. Check gradeLevel first. Set overrideLimits to true only for limits your school confirmed.`,
  ];
}

export function awardReviewDecision(reasons: string[]) {
  return {
    status: "review_required" as const,
    canCalculate: false,
    reviewReasons: reasons,
    nextQuestions: reasons,
    contract: { authoritative: false, calculationStatus: "review_required" as const },
  };
}

export interface V2Warning {
  id: string;
  severity: "info" | "review";
  message: string;
}

function warningId(message: string): string {
  if (message.includes("Proportional is not used")) return "EFFECTIVE_EQUAL_NO_CURRENT_SOR";
  const category = message.includes("Traditional 685.203") ? "TRADITIONAL_PRORATION_SOR_GUARD"
    : message.includes("Parent PLUS aggregate") ? "PARENT_PLUS_AGGREGATE_REQUIRED"
    : message.includes("AY denominator") ? "AY_DENOMINATOR_REVIEW"
    : message.includes("Less-than-half-time") ? "LTHT_TERM_REVIEW"
    : message.includes("Single-term") || message.includes("single-term") ? "SINGLE_TERM_SCOPE_REVIEW"
    : message.includes("gross Direct Loan") ? "GROSS_NET_DISPLAY_INFO"
    : message.includes("Set overrideLimits to true") ? "TYPED_LIMIT_NOT_USED"
    : message.toLowerCase().includes("fee") ? "LOAN_FEE_INFO"
    : "SOR_REVIEW";
  let hash = 2166136261;
  for (let i = 0; i < message.length; i++) {
    hash ^= message.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${category}_${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

export function toV2Warnings(messages: string[], externalChecks: string[]): V2Warning[] {
  const all = [...messages, ...externalChecks];
  return Array.from(
    new Map(
      all.map((message) => [
        message,
        {
          id: warningId(message),
          severity: /gross Direct Loan|loan fees|not net of loan fees/i.test(message) ? "info" as const : "review" as const,
          message,
        },
      ]),
    ).values(),
  );
}

export function v2PolicyDecision(data: Record<string, unknown>, authoritative = true) {
  const sorApplicable = data.sorApplicable === true;
  const distributionStage = Array.isArray(data.calculationStages)
    ? data.calculationStages.find((stage: unknown) =>
        typeof stage === "object" && stage !== null && (stage as { id?: string }).id === "parent-distribution") as { output?: Record<string, unknown> } | undefined
    : undefined;
  return {
    sorApplicable,
    reasonCode: sorApplicable ? "SOR_APPLIES" : "SOR_NOT_APPLIED",
    selectedDistributionModel: distributionStage?.output?.selectedDistributionModel ?? null,
    effectiveDistributionModel: data.effectiveDistributionModel ?? null,
    authoritative,
  };
}
