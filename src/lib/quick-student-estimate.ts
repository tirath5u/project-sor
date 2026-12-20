import { z } from "zod";
import { lookupLimits } from "@/lib/loanLimits";
import { activeKeys, calculateSORWithChildTerms, defaultInputs, type TermKey } from "@/lib/sor";
import { publicCalculationReview } from "@/lib/mcp/public-review";
import { ENGINE_VERSION, MCP_VERSION, POLICY_SNAPSHOT_DATE, RELEASE_ID } from "@/lib/sor.version";

const credits = z.number().min(0).max(60);
const fullTime = credits.positive();
const money = z.number().min(0).max(10_000_000);
const termKeys = ["term1", "term2", "term3", "term4"] as const;
const term = z.object({ credits, fullTimeCredits: fullTime.optional() }).strict();

export const quickStudentInputFields = {
  level: z.enum(["undergraduate", "graduate"]).optional(),
  grade: z.enum(["firstYear", "secondYear", "thirdYearOrHigher", "graduate", "professional"]).optional(),
  dependency: z.enum(["dependent", "independent"]).optional(),
  terms: z.array(term).min(1).max(4).optional(),
  fullTimeCreditsPerTerm: fullTime.optional(),
  graduateFullTimeUnknown: z.boolean().optional().describe("Use only after the student says they do not know their school's full-time credits."),
  numberOfTerms: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
  summer: term.optional(),
  interimException: z.boolean().optional().describe("Use true only for a school-confirmed interim exception."),
  costOfAttendance: money.optional(),
  otherAid: money.optional(),
  financialNeed: money.optional(),
  requestedGradPlus: money.optional(),
  distribution: z.enum(["equal", "proportional"]).optional(),
  singleTermPaymentPeriod: z.enum([...termKeys, "summer1"]).optional(),
  calendar: z.enum(["standardSemesters", "otherOrUnknown"]).optional(),
  schoolReview: z.enum(["remainingPeriodProration", "paidHistory", "withdrawalOrTransfer", "enrollmentDefinition", "exceptionOrAggregate"]).optional(),
};

export const QuickStudentInput = z.object(quickStudentInputFields).strict();
type QuickStudentInput = z.infer<typeof QuickStudentInput>;

const disclaimer = "Estimate for planning. Not an award and not official guidance.";
const sources = [
  "https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol8/ch4-annual-aggregate-and-lifetime-loan-limits",
  "https://fsapartners.ed.gov/sites/default/files/2026-08/FAQReducingAnnualLoanLimitsLessthanFullTimeEnrollment.pdf",
];
const meta = { engineVersion: ENGINE_VERSION, mcpVersion: MCP_VERSION, policySnapshotDate: POLICY_SNAPSHOT_DATE, releaseId: RELEASE_ID };

type Assumption = { fact: string; value: string | number | boolean; explanation: string; ifWrong: string };
const reviewQuestions = {
  remainingPeriodProration: "Does your school consider this the final remaining period shorter than an academic year? Ask for its traditional proration calculation, not a second SOR reduction.",
  paidHistory: "What gross amount did your school already pay, and what credits did it count before the next disbursement?",
  withdrawalOrTransfer: "Which loan period and credits is your school using after the withdrawal or transfer?",
  enrollmentDefinition: "Which of your credits count for Title IV, and how many credits are full time for the payment period?",
  exceptionOrAggregate: "What interim exception status and remaining aggregate loan eligibility did your school verify?",
};

function response(status: "needs_input" | "review_required" | "estimated", askNext: string[]) {
  return { status, askNext: askNext.slice(0, 2), disclaimer, sources, meta };
}

export function quickStudentEstimate(raw: unknown) {
  const parsed = QuickStudentInput.safeParse(raw);
  if (!parsed.success) {
    return {
      ...response("needs_input", ["Supply only the supported estimate fields with valid values. Do not include personal identifiers."]),
      invalidInput: true,
    };
  }
  const value = parsed.data;
  if (value.schoolReview) return response("review_required", [reviewQuestions[value.schoolReview]]);
  if (value.calendar === "otherOrUnknown") {
    return response("review_required", ["Can your school confirm the calendar and payment periods? This quick estimate only models standard semesters."]);
  }
  const { level, grade, terms, summer } = value;
  const graduate = level === "graduate";
  const validGrade = graduate
    ? grade === "graduate" || grade === "professional"
    : grade === "firstYear" || grade === "secondYear" || grade === "thirdYearOrHigher";
  const missing = [
    ...(!level ? ["Are you an undergraduate or a graduate or professional student?"] : []),
    ...(level === "undergraduate" && !validGrade ? ["What year are you in: first, second, or third year or higher?"] : []),
    ...(level === "undergraduate" && !value.dependency ? ["Does your school consider you dependent or independent for federal aid?"] : []),
    ...(graduate && grade && !validGrade ? ["Are you in a graduate or professional program?"] : []),
  ];
  const count = value.numberOfTerms ?? 2;
  if (!terms || terms.length !== count) {
    missing.push(`How many credits will you take in each of the ${count} standard terms? If your year has a different number of terms, tell me.`);
  }
  if (missing.length || !level || !terms) return response("needs_input", missing);

  const fullTimeMissing = [...terms, ...(summer ? [summer] : [])].some(
    (t) => t.fullTimeCredits === undefined && value.fullTimeCreditsPerTerm === undefined,
  );
  const ftQuestion = "How many credits does your school count as full time in each term of your graduate program? Say if you don't know.";
  if (graduate && fullTimeMissing && !value.graduateFullTimeUnknown) {
    return response("needs_input", [ftQuestion]);
  }
  if (value.singleTermPaymentPeriod && (
    value.singleTermPaymentPeriod === "summer1" ? !summer : termKeys.indexOf(value.singleTermPaymentPeriod) >= count
  )) return response("needs_input", ["Which included term does your single-term loan cover?"]);

  const exception = value.interimException ?? false;
  if ((value.requestedGradPlus ?? 0) > 0 && graduate && exception && value.costOfAttendance === undefined) {
    return response("needs_input", ["What cost of attendance does your school use for this loan period? A Grad PLUS amount depends on that budget."]);
  }
  const gradeLevel = grade === "professional" ? "g10" : graduate ? "g8"
    : grade === "firstYear" ? "g1" : grade === "secondYear" ? "g2" : "g3";
  const dependency = graduate ? "independent" : value.dependency!;
  const limits = lookupLimits(gradeLevel, dependency, false, exception);
  const assumptions: Assumption[] = [];
  function assume(fact: string, used: Assumption["value"], explanation: string, ifWrong: string) {
    assumptions.push({ fact, value: used, explanation, ifWrong });
  }
  if (!value.calendar || !value.numberOfTerms || !summer) assume(
    "calendar", `${count} standard semesters${summer ? " plus summer" : ", no summer"}`,
    "I modeled the supplied terms as standard semesters, with no summer unless you included it.",
    "A different calendar, summer enrollment, or a shorter loan period can change the percentage or whether the rule applies.",
  );
  if (graduate && !grade) assume("program", "graduate",
    "I used the standard graduate tier, not the professional tier.",
    "A qualifying professional program can have a different annual limit.");
  if (!value.singleTermPaymentPeriod) assume("loanPeriod", "academic year",
    "I modeled a loan covering the academic year, not a single-term loan.",
    "A true one-term loan starts from a different limit; this is not a final-period proration calculation.");
  if (value.costOfAttendance === undefined) assume("costOfAttendance", "not limiting",
    "I assumed your school budget does not lower the loan limit.",
    "A lower cost of attendance can lower the amount before the reduction.");
  if (value.otherAid === undefined) assume("otherAid", 0,
    "I assumed no other aid that lowers the loan.",
    "Other aid can lower how much room remains in the school budget.");
  if (!graduate && value.financialNeed === undefined) assume("financialNeed", "not limiting",
    "I assumed your financial need covers the Subsidized amount.",
    "Lower need can reduce Subsidized and change the mix of Subsidized and Unsubsidized.");
  if (value.interimException === undefined) assume("interimException", false,
    "I used the new limits and assumed no interim exception.",
    "If you enrolled in this program by June 30, 2026 and received a Direct Loan for it before July 1, ask your school whether different limits or Grad PLUS eligibility apply.");
  if (!value.distribution) assume("distribution", "proportional",
    "I used your credits to split money across terms when a reduction applies.",
    "Your school may use equal payments instead. That can change the term amounts, not the annual limit.");
  assume("amountsAlreadyPaid", 0, "I assumed nothing has been paid for this loan yet.",
    "Prior payments can change what remains; ask your school about a later payment.");
  if (graduate && value.requestedGradPlus === undefined) assume("gradPlusRequest", 0,
    "I estimated your Direct Unsubsidized loan without a Grad PLUS request.",
    "A school-confirmed exception and your school's budget are needed to estimate a Grad PLUS request.");

  const askNext = [
    ...(graduate && fullTimeMissing ? [ftQuestion] : []),
    ...(!graduate && fullTimeMissing ? ["Does your school use 12 credits as full time for these terms?"] : []),
    ...(!graduate && value.financialNeed === undefined ? ["Has your school calculated your financial need for Subsidized loans?"] : []),
    ...(value.interimException === undefined ? ["Were you enrolled in this program on June 30, 2026, and did you receive a Direct Loan for it before July 1?"] : []),
    ...(value.costOfAttendance === undefined || value.otherAid === undefined ? ["What cost of attendance and other aid does your school use?"] : []),
    ...(!value.singleTermPaymentPeriod ? ["Does the loan actually cover only one term?"] : []),
  ];

  function estimate(fallback: number) {
    const used = [...assumptions];
    if (fullTimeMissing) used.push({
      fact: "fullTimeCreditsPerTerm",
      value: fallback,
      explanation: graduate
        ? `Your school sets graduate full time. This example uses ${fallback} credits for each term whose full-time credits you did not provide.`
        : "I used 12 credits for each term whose full-time credits you did not provide.",
      ifWrong: "A different full-time number changes both the annual percentage and whether a term is at least half time.",
    });
    const base = defaultInputs();
    base.programLevel = level!;
    base.gradeLevel = gradeLevel;
    base.dependency = dependency;
    base.numStandardTerms = count;
    base.coa = value.costOfAttendance ?? limits.sub + limits.unsub + (value.otherAid ?? 0);
    base.otherAid = value.otherAid ?? 0;
    base.annualNeed = value.financialNeed ?? limits.sub;
    base.loanLimitException = exception;
    base.requestedGradPlus = graduate ? value.requestedGradPlus ?? 0 : 0;
    base.distributionModel = value.distribution ?? "proportional";
    // The engine's ordinary baseline already moves unused need into Unsub.
    // Do not refill the budget-limited baseline after the reduction.
    base.applySubUnsubShift = false;
    base.includeSummer1 = !!summer;
    if (value.singleTermPaymentPeriod) {
      base.loanPeriodScope = "singleTerm";
      base.singleTermPaymentPeriod = value.singleTermPaymentPeriod;
    }
    Object.values(base.terms).forEach((t) => { t.enabled = false; });
    function apply(key: TermKey, t: z.infer<typeof term>) {
      Object.assign(base.terms[key], {
        enabled: true,
        enrolledCredits: t.credits,
        ftCredits: t.fullTimeCredits ?? value.fullTimeCreditsPerTerm ?? fallback,
      });
    }
    terms!.forEach((t, index) => apply(termKeys[index], t));
    if (summer) apply("summer1", summer);
    base.ayFtCredits = activeKeys(base).reduce((sum, key) => sum + base.terms[key].ftCredits, 0);

    const result = calculateSORWithChildTerms(base);
    const review = publicCalculationReview(base, result);
    return {
      estimate: {
        sorPercent: result.sorPctRounded,
        fullTimeYearCredits: result.ftSumAll,
        enrolledYearCredits: result.enrolledSumAll,
        reducedSub: result.reducedSub,
        reducedUnsub: result.reducedUnsub,
        reducedGradPlus: result.reducedGradPlus,
        grossAnnualTotal: result.reducedSub + result.reducedUnsub + result.reducedGradPlus,
        grossTermPayouts: result.termResults.map((t) => ({
          term: t.label,
          subsidized: t.finalSub,
          unsubsidized: t.finalUnsub,
          gradPlus: t.finalGradPlus,
        })),
        unavailableSub: result.unavailableSub,
        unavailableUnsub: result.unavailableUnsub,
        unavailableGradPlus: result.unavailableGradPlus,
        termSplitOptions: review.termSplitOptions,
        gradPlusBasisConflict: review.gradPlusBasisConflict,
      },
      assumptions: used,
      warnings: [...result.warnings, ...review.warnings.map((warning) => warning.message)],
    };
  }
  const examples = graduate && fullTimeMissing
    ? ([6, 9, 12] as const).map((fullTimeCreditsPerTerm) => ({ fullTimeCreditsPerTerm, ...estimate(fullTimeCreditsPerTerm) }))
    : undefined;
  return {
    ...response("estimated", askNext),
    ...(examples ? examples[1] : estimate(12)),
    ...(examples ? { examples, primaryIsIllustrative: true } : {}),
  };
}
