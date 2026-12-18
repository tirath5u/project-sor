import type { SORInputs, SORResults } from "@/lib/sor";
import type { V2Normalization } from "@/lib/sor-v2-contract";

export function publicReviewReasons(
  input: SORInputs,
  data: SORResults,
  normalized: V2Normalization,
): string[] {
  const reasons = [...normalized.externalChecks];
  if (data.gradPlusBasisConflict) {
    reasons.push("Grad PLUS estimates differ. Confirm the applicable basis with the school before awarding.");
  }
  const hasPaidHistory = Object.values(input.terms).some((term) =>
    (term.paidSub ?? 0) > 0 || (term.paidUnsub ?? 0) > 0 || (term.paidGradPlus ?? 0) > 0,
  );

  if (input.loanPeriodScope === "singleTerm" && hasPaidHistory) {
    reasons.push("Single-term paid history and a later disbursement need school review; this tool does not infer how prior payments belong to the selected loan period.");
  }
  if (input.loanPeriodScope === "annualMultiTerm"
    && input.viewMode === "plan"
    && !hasPaidHistory
    && data.termResults.filter((term) => term.eligible).length === 2
    && [data.reducedSub, data.reducedUnsub, data.reducedGradPlus]
      .some((value) => Number.isInteger(value) && value % 2 !== 0)) {
    reasons.push("The placement of a residual dollar across two payable terms is under review. Confirm the institution's disbursement allocation before using term amounts.");
  }

  return [...new Set(reasons)];
}

// A hold on the term split must not hide the independent loan estimates.
// Never expose term payouts or bypass missing facts and external checks.
export function gradReviewAmounts(input: SORInputs, data: SORResults, normalized: V2Normalization) {
  if (normalized.blocked || normalized.externalChecks.length || normalized.missingRequiredInputs.length ||
      !input.requestedGradPlus || !data.initialGradPlus) return undefined;
  return {
    sorPctRounded: data.sorPctRounded,
    reducedSub: data.reducedSub,
    reducedUnsub: data.reducedUnsub,
    reducedGradPlus: data.reducedGradPlus,
    gradPlusBasisConflict: data.gradPlusBasisConflict,
  };
}
