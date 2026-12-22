import { hasHistoricalActivity, type SORInputs, type SORResults } from "@/lib/sor";
import type { V2Normalization, V2Warning } from "@/lib/sor-v2-contract";

export function publicReviewReasons(input: SORInputs, normalized: V2Normalization): string[] {
  const reasons = [...normalized.externalChecks, ...normalized.awardReviewReasons];
  const hasPaidHistory = Object.values(input.terms).some(
    (term) => (term.paidSub ?? 0) > 0 || (term.paidUnsub ?? 0) > 0 || (term.paidGradPlus ?? 0) > 0,
  );

  if (input.loanPeriodScope === "singleTerm" && hasPaidHistory) {
    reasons.push(
      "Single-term paid history and a later disbursement need school review; this tool does not infer how prior payments belong to the selected loan period.",
    );
  }

  return [...new Set(reasons)];
}

// A clean loan-period estimate is independent of the unresolved paid-history allocation.
export function heldLoanPeriodEstimate(
  input: SORInputs,
  data: SORResults,
  normalized: V2Normalization,
) {
  if (
    normalized.blocked ||
    normalized.externalChecks.length ||
    normalized.awardReviewReasons.length ||
    normalized.missingRequiredInputs.length ||
    input.loanPeriodScope !== "singleTerm"
  )
    return undefined;
  return {
    sorPctRounded: data.sorPctRounded,
    reducedSub: data.reducedSub,
    reducedUnsub: data.reducedUnsub,
    reducedGradPlus: data.reducedGradPlus,
    gradPlusBasisConflict: data.gradPlusBasisConflict,
  };
}

function residualOptions(input: SORInputs, data: SORResults) {
  if (
    input.loanPeriodScope === "singleTerm" ||
    input.viewMode !== "plan" ||
    Object.values(input.terms).some(hasHistoricalActivity) ||
    input.childTerms?.count
  )
    return [];
  const payable = data.termResults.filter((term) => term.eligible);
  if (payable.length !== 2) return [];
  const [a, b] = payable;
  if (
    data.effectiveDistributionModel === "proportional" &&
    a.effectiveCredits !== b.effectiveCredits
  ) {
    return [];
  }

  return (
    [
      ["subsidized", "Sub"],
      ["unsubsidized", "Unsub"],
      ["gradPlus", "GradPlus"],
    ] as const
  ).flatMap(([loanType, suffix]) => {
    const annualAmount = data[`reduced${suffix}`];
    const first = a[`final${suffix}`];
    const second = b[`final${suffix}`];
    const firstCap = a[`coaCap${suffix}`];
    const secondCap = b[`coaCap${suffix}`];
    if (
      (suffix === "GradPlus" && data.gradPlusBasisConflict) ||
      data[`unavailable${suffix}`] !== 0 ||
      first + second !== annualAmount ||
      Math.abs(first - second) !== 1 ||
      (firstCap > 0 && second > firstCap) ||
      (secondCap > 0 && first > secondCap)
    )
      return [];
    return [
      {
        loanType,
        annualAmount,
        placements: [
          { [a.key]: first, [b.key]: second },
          { [a.key]: second, [b.key]: first },
        ],
      },
    ];
  });
}

export function publicCalculationReview(input: SORInputs, data: SORResults) {
  const options = residualOptions(input, data);
  const warnings: V2Warning[] = [];
  if (options.length) {
    warnings.push({
      id: "TERM_SPLIT_RESIDUAL_DOLLAR",
      severity: "review",
      message:
        "The annual amounts do not change. The modeled split and the other one-dollar placement are shown in termSplitOptions. Confirm the term allocation with your school.",
    });
  }
  if (data.gradPlusBasisConflict) {
    warnings.push({
      id: "GRAD_PLUS_BASIS_CONFLICT",
      severity: "review",
      message:
        data.gradPlusBasisConflict.primary.basis === "FAQ 19-20"
          ? "Grad PLUS estimates differ. The FAQ estimate is shown first and is the basis for the modeled payouts; the Handbook amount is an alternate annual estimate. Confirm the applicable basis with your school."
          : "Grad PLUS estimates differ. The Handbook estimate was selected and is the basis for the modeled payouts; the FAQ amount is an alternate annual estimate. Confirm the applicable basis with your school.",
    });
  }
  return {
    authoritative: !data.gradPlusBasisConflict,
    termAllocationRequiresSchoolReview: options.length > 0 || !!data.gradPlusBasisConflict,
    gradPlusBasisConflict: data.gradPlusBasisConflict,
    termSplitOptions: options.length ? options : undefined,
    warnings,
  };
}
