/**
 * Shared, scope-aware shape for the advanced student estimate. The REST endpoint,
 * the ChatGPT tool and the web form all read amounts through this, so a one-term
 * amount is never labeled as an annual amount.
 */
import { defaultInputs, type SORInputs, type SORResults, type TermKey } from "@/lib/sor";

export function scopedEstimate(data: SORResults) {
  const total = data.reducedSub + data.reducedUnsub + data.reducedGradPlus;
  if (data.loanPeriodScope === "singleTerm") {
    return {
      sorPercent: data.sorPctRounded,
      amountScope: "singleTermLoanPeriod" as const,
      ...(data.singleTermPaymentPeriod
        ? { singleTermPaymentPeriod: data.singleTermPaymentPeriod }
        : {}),
      estimatedLoanPeriodSub: data.reducedSub,
      estimatedLoanPeriodUnsub: data.reducedUnsub,
      estimatedLoanPeriodGradPlus: data.reducedGradPlus,
      estimatedLoanPeriodTotal: total,
      grossBasis: true as const,
    };
  }
  return {
    sorPercent: data.sorPctRounded,
    amountScope: "annualMultiTerm" as const,
    estimatedAnnualSub: data.reducedSub,
    estimatedAnnualUnsub: data.reducedUnsub,
    estimatedAnnualGradPlus: data.reducedGradPlus,
    estimatedAnnualTotal: total,
    grossBasis: true as const,
  };
}

export const ADVANCED_UNKNOWN = "unknown";

export type AdvancedForm = Record<string, string | boolean>;

const GRAD_LEVELS = new Set(["g8", "g9", "g10", "g11", "g12", "g13"]);
export const isGradLevel = (gradeLevel: unknown) => GRAD_LEVELS.has(String(gradeLevel));

const TERM_NAMES: Partial<Record<TermKey, string>> = {
  term1: "Fall",
  term2: "Spring",
  summer1: "Summer",
};
/** Student-readable name of a term the advanced form can send. */
export const advancedTermName = (key: unknown) =>
  TERM_NAMES[key as TermKey] ?? "the selected term";

/** Terms a one-term loan can cover, given the form's academic-year setup. */
export function singleTermChoices(form: AdvancedForm): { value: TermKey; label: string }[] {
  const keys: TermKey[] = form["summer"] ? ["term1", "term2", "summer1"] : ["term1", "term2"];
  return keys.map((value) => ({ value, label: advancedTermName(value) }));
}

/** The chosen term, falling back to Fall when the choice is no longer part of the setup. */
export function selectedSingleTerm(form: AdvancedForm): TermKey {
  const chosen = singleTermChoices(form).find((choice) => choice.value === form["singleTerm"]);
  return chosen?.value ?? "term1";
}

export function buildAdvanced(form: AdvancedForm) {
  const base = defaultInputs();
  const summer = Boolean(form["summer"]);
  const scope = form["scope"] as SORInputs["loanPeriodScope"];
  const input = {
    ...base,
    awardYear: form["awardYear"] as SORInputs["awardYear"],
    programLevel: isGradLevel(form["gradeLevel"])
      ? ("graduate" as const)
      : ("undergraduate" as const),
    gradeLevel: form["gradeLevel"] as SORInputs["gradeLevel"],
    dependency: form["dependency"] as SORInputs["dependency"],
    loanPeriodScope: scope,
    ayType: form["ayType"] as SORInputs["ayType"],
    numStandardTerms: 2 as const,
    ayFtCredits: Number(form["ayFtCredits"]),
    annualNeed: Number(form["annualNeed"]),
    coa: Number(form["coa"]),
    otherAid: Number(form["otherAid"]),
    distributionModel: form["method"] as SORInputs["distributionModel"],
    includeSummer1: summer,
    summerPosition: (summer ? "trailer" : "none") as SORInputs["summerPosition"],
    terms: { ...base.terms },
    studentDisclosureAcknowledged: true,
  } as SORInputs & Record<string, unknown>;

  const paid = (key: string) => (form[key] === "" ? null : Number(form[key]));
  input.terms.term1 = {
    ...base.terms.term1,
    enabled: true,
    ftCredits: Number(form["ftCredits"]),
    enrolledCredits: Number(form["fallCredits"]),
    paidSub: paid("fallPaidSub"),
    paidUnsub: paid("fallPaidUnsub"),
  };
  input.terms.term2 = {
    ...base.terms.term2,
    enabled: true,
    ftCredits: Number(form["ftCredits"]),
    enrolledCredits: Number(form["springCredits"]),
    paidSub: paid("springPaidSub"),
    paidUnsub: paid("springPaidUnsub"),
  };
  input.terms.summer1 = {
    ...base.terms.summer1,
    enabled: summer,
    ftCredits: Number(form["ftCredits"]),
    enrolledCredits: summer ? Number(form["summerCredits"]) : 0,
  };
  for (const key of ["term3", "term4", "summer2", "winter1", "winter2"] as const)
    input.terms[key] = { ...base.terms[key], enabled: false, enrolledCredits: 0 };

  // "I do not know" leaves the derived denominator in place and lets the shared
  // engine attach its institutional-verification external check. It is never
  // silently replaced with a guess.
  if (form["denominatorOverride"] !== "" && form["denominatorOverride"] !== ADVANCED_UNKNOWN) {
    input.ayFtCredits = Number(form["denominatorOverride"]);
    input.ayDenominatorVerified = true;
  }
  if (scope === "singleTerm") {
    input["coaScope"] = "singleTerm";
    // The academic-year setup stays as entered; only the loan's payment period is named.
    input.singleTermPaymentPeriod = selectedSingleTerm(form);
  }
  return input;
}
