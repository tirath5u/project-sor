/**
 * Schedule of Reductions (SOR) - Calculation engine (v18 master parity).
 *
 * Implements the Department of Education FIVE-STEP process plus Sections G/H
 * of the v18 master spreadsheet:
 *
 *   STEP 1 - Initial Maximum Annual Loan Limit (statutory + need cap, by loan type).
 *            v18 takes a single Annual Financial Need and splits it: Sub gets
 *            the lesser of need and the Sub statutory cap; Unsub gets the
 *            remaining need up to the Unsub statutory cap. Override toggle
 *            keeps Sub/Unsub need editable independently for QA.
 *   STEP 2 - AY enrollment % = Σ enrolledAY ÷ AY-FT credits.
 *            Loan annual limit = initialMax × min(ayPct, 100%).
 *   STEP 3 - Per-term SHARE of the annual loan limit. Two models (v18 § G):
 *              · "equal"        → annual ÷ N eligible terms
 *              · "proportional" → remaining dollars × (current enrolled credits ÷
 *                remaining eligible enrolled credits)
 *            Whole-dollar; remaining terms are rebalanced after each term.
 *   STEP 4 - Per-term ENROLLMENT % = term enrolled ÷ term FT (can exceed 100%).
 *   STEP 5 - Disbursement = termShare × min(termPct, 100%). Plus v18 § H
 *            balance-forward: any unspent share (term % < 100%, ineligible
 *            term, or already-paid term that drew less than its share) flows
 *            forward to subsequent eligible terms - capped at each forward
 *            term's own ceiling.
 *
 * Disbursement (recalculation) mode:
 *   When a term is marked "Disbursed", its actualCredits replaces the planned
 *   enrollment for the AY-pct calculation, the dollar paid is locked in, and
 *   the engine recomputes the remaining-term plan from there. Over/under-awards
 *   are applied as adjustments to the next undisbursed term (clawback or
 *   balloon). Mirrors ED Scenarios 1, 2, 5, 9.1, 10.1.
 */

import {
  lookupLimits,
  isGradOrProf,
  OBBB_TABLE_IS_PLACEHOLDER,
  type GradeLevel,
  type Dependency,
} from "./loanLimits";
import {
  allocateChildTerms,
  type ChildTermsInput,
  type ChildAllocationResult,
} from "./child-terms";

export type CalType = 1 | 2 | 3 | 4;
export type ProgramLevel = "undergraduate" | "graduate";
export type SummerPosition = "none" | "trailer" | "header";
export type AYType = "SAY" | "BBAY1" | "BBAY2" | "BBAY3";
export type ViewMode = "plan" | "disbursement";
export type DistributionModel = "equal" | "proportional";
export type LoanPeriodScope = "annualMultiTerm" | "singleTerm";

export type TermKey =
  | "term1"
  | "term2"
  | "term3"
  | "term4"
  | "summer1"
  | "summer2"
  | "winter1"
  | "winter2";

export interface TermInput {
  key: TermKey;
  label: string;
  enabled: boolean;
  /**
   * Module participation flag (maps to spreadsheet B15:B18).
   *
   * Current behavior: `enabled = true` means the term is included in both the
   * AY SOR numerator AND the loan-period disbursement distribution. `enabled = false`
   * means excluded from both. This mirrors the spreadsheet's Yes/No toggle.
   *
   * Future design: split into three independent flags:
   *   - `includeInAySorNumerator`  - count enrolled credits in Step 2 AY%
   *   - `includeInAyFtDenominator` - count FT credits in Step 2 denominator
   *   - `includeInDistribution`     - include in Step 3 term-share distribution
   * These would allow a summer or winter module to contribute to AY% without
   * receiving a disbursement share, or vice versa.
   */
  ftCredits: number;
  enrolledCredits: number;
  /** Disbursement mode: true once funds released this term. Locks paidSub/Unsub. */
  disbursed: boolean;
  /** Disbursement mode: actual credits enrolled at the time of this disbursement.
   * Replaces enrolledCredits in AY-pct math for past terms. */
  actualCredits: number | null;
  /** Net-paid Sub. `null` = user has not entered a value yet (do NOT anchor).
   *  `0` = explicit zero (anchor at $0). Any positive number anchors that amount. */
  paidSub: number | null;
  /** Net-paid Unsub. Same null/zero semantics as paidSub. */
  paidUnsub: number | null;
  /** Refunded Sub. Null = blank, 0 = explicit zero. */
  refundSub: number | null;
  /** Refunded Unsub. Null = blank, 0 = explicit zero. */
  refundUnsub: number | null;
  coaCapSub: number;
  coaCapUnsub: number;
  /** v19 - Grad PLUS (DLGP) per-term tracking (third parallel bucket). */
  paidGradPlus?: number | null;
  refundGradPlus?: number | null;
  coaCapGradPlus?: number;
}

export interface LoanConstraints {
  sub?: number;
  unsub?: number;
  gradPlus?: number;
  combined?: number;
  reallocateSubRoom?: true;
  requestedSub?: number;
  requestedUnsub?: number;
}

export type GradPlusBasis = "faq" | "handbook";

export interface SORInputs {
  constraints?: LoanConstraints;
  viewMode: ViewMode;
  calType: CalType;
  calendarCategory?: "standardTerm" | "nonstandardEqualNineWeeks" | "nonstandardNonSE9W" | "nonstandardNeedsReview" | "nontermCreditHour" | "clockHour" | "subscription";
  programLevel: ProgramLevel;
  summerPosition: SummerPosition;
  ayType: AYType;
  loanPeriodScope: LoanPeriodScope;
  singleTermPaymentPeriod?: TermKey;
  numStandardTerms: 1 | 2 | 3 | 4;
  includeSummer1: boolean;
  includeSummer2: boolean;
  includeWinter1: boolean;
  includeWinter2: boolean;
  /** AY full-time credit hours (Step 2 denominator). 0 → auto-sum of term FT. */
  ayFtCredits: number;
  /** Grade Level + Dependency drive Step 1 lookup. */
  gradeLevel: GradeLevel;
  dependency: Dependency;
  /** Dependent undergrad whose parents were denied PLUS - unlocks Independent Unsub cap. */
  parentPlusDenied: boolean;
  parentPlusExceptional?: boolean;
  /** School-validated Parent PLUS aggregate used. Null means not yet verified. */
  parentPlusAggregateUsed?: number | null;
  /** Override the lookup with manual statutory caps. */
  overrideLimits: boolean;
  /** Single-input v18 model: total annual financial need; engine splits Sub/Unsub. */
  annualNeed: number;
  loanPeriodNeed?: number | null;
  subStatutory: number;
  unsubStatutory: number;
  /** v18 § G - per-term share model. */
  distributionModel: DistributionModel;
  /** Apply Sub→Unsub shift after Step 2 (combined cap behavior per OBBBA). */
  applySubUnsubShift: boolean;
  /** Per the 4/15 VFG: when Need < statutory, reduce Need to the SOR cap FIRST,
   *  then re-apply SOR % to that reduced Need. ("Double-reduction".) */
  applyDoubleReduction: boolean;
  /** Count LTHT (below-half-time) credits in the AY-pct numerator (term still pays $0). */
  countLthtInAyPct: boolean;
  terms: Record<TermKey, TermInput>;
  /** v19 - Award Year. SOR only applies to "2026-27"+. "2025-26" disables the SOR%. */
  awardYear?: "2025-26" | "2026-27";
  /** v19 - Loan Limit Exception (grandfathered). Switches Sub/Unsub limit table and gates
   *  2026-27 Grad PLUS output in this public SOR engine. */
  loanLimitException?: boolean;
  /** v19 - Cost of Attendance (Section B). Drives Grad PLUS cap. */
  coa?: number;
  /** v19 - Other Non-PLUS Aid (Pell, grants, scholarships, outside loans).
   *  Excludes Sub/Unsub/PLUS by definition. */
  otherAid?: number;
  /** v19 - Student-requested Grad PLUS amount (the borrowing ceiling). */
  requestedGradPlus?: number;
  /** Which ED method sizes a reduced 2026-27 Grad PLUS loan. Default "faq".
   *  "faq" subtracts the reduced Unsub (FAQ 19-20); "handbook" subtracts the
   *  Unsub before reduction (Handbook Vol. 8 Ch. 4 Examples 1 and 2). */
  gradPlusBasis?: GradPlusBasis;
  /** Optional V56 parent-term child/module allocation layer. */
  childTerms?: ChildTermsInput;
  /** FY27 Direct Loan fee percentages used only for net display. */
  feeSubUnsubPercent: number;
  feeGradPlusPercent: number;
  /** V56 online contract: valid traditional proration suppresses SOR. */
  traditionalProrationApplies?: boolean;
  /** V56 online contract: institution-verified denominator review state. */
  ayDenominatorVerified?: boolean;
}

export interface TermResult {
  key: TermKey;
  label: string;
  enabled: boolean;
  ftCredits: number;
  halfTime: number;
  enrolledCredits: number;
  effectiveCredits: number; // actual if disbursed-mode locked, else planned
  termPct: number; // Step 4 (raw, can exceed 1)
  termPctCapped: number; // min(termPct, 1)
  intensityPct: number; // this term's enrolled credits divided by its FT credits
  shareSub: number; // Step 3 share
  shareUnsub: number;
  eligible: boolean;
  status: "eligible" | "below_half_time" | "off";
  disbursed: boolean;
  paidSub: number;
  paidUnsub: number;
  refundSub: number;
  refundUnsub: number;
  netPaidSub: number;
  netPaidUnsub: number;
  calcSub: number; // raw post-Step-5 disbursement
  calcUnsub: number;
  finalSub: number; // after COA cap
  finalUnsub: number;
  coaCapSub: number;
  coaCapUnsub: number;
  /** Adjustment relative to a prior plan (disbursement mode). */
  adjustmentSub: number;
  adjustmentUnsub: number;
  /** v19 - Grad PLUS bucket. */
  shareGradPlus: number;
  calcGradPlus: number;
  finalGradPlus: number;
  paidGradPlus: number;
  refundGradPlus: number;
  netPaidGradPlus: number;
  coaCapGradPlus: number;
  adjustmentGradPlus: number;
  /** Per-term cap diagnostic exceedance flags (informational; spec §4.8). */
  exceedsPerTermCapSub: boolean;
  exceedsPerTermCapUnsub: boolean;
  exceedsPerTermCapGradPlus: boolean;
}

export interface RecalcEvent {
  trigger: TermKey;
  triggerLabel: string;
  beforeAyPct: number;
  afterAyPct: number;
  beforeAnnualSub: number;
  afterAnnualSub: number;
  beforeAnnualUnsub: number;
  afterAnnualUnsub: number;
  appliedToTerm: TermKey | null;
  adjustmentSub: number;
  adjustmentUnsub: number;
  note: string;
}

export interface GradPlusEstimate {
  basis: "FAQ 19-20" | "Handbook Vol. 8 Ch. 4";
  amount: number;
}

export interface SORResults {
  enrolledSumAll: number;
  ftSumAll: number;
  ayFtUsed: number;
  enrollmentFractionRaw: number;
  sorPctRounded: number; // = min(1, round(ayPct*100)/100)
  noReduction: boolean;
  /** Effective statutory caps actually used by the engine (lookup or override). */
  effectiveSubStatutory: number;
  effectiveUnsubStatutory: number;
  effectiveCombinedLimit: number;
  /** Derived Sub need (= min(annualNeed, subStatutory)). */
  subNeed: number;
  /** Derived Unsub need (= min(annualNeed − subNeed, unsubStatutory)). */
  unsubNeed: number;
  subBaseline: number;
  unsubBaseline: number;
  /** Step 1 baseline before Need-cap reduction (for double-reduction display). */
  subStatBaseline: number;
  unsubStatBaseline: number;
  /** Reduced (adjusted) Need cap after first SOR pass - only differs when
   *  applyDoubleReduction is on AND Need < Statutory. */
  subNeedAdjusted: number;
  unsubNeedAdjusted: number;
  doubleReductionApplied: boolean;
  /** Additional Unsub headroom (PLUS-denial uplift), subject to SOR. */
  additionalUnsubBase: number;
  additionalUnsubReduced: number;
  reducedSubRaw: number;
  reducedUnsubRaw: number;
  reducedSub: number; // annual loan limit (Sub) post-shift
  reducedUnsub: number;
  shiftedToUnsub: number;
  paidSubTotal: number;
  paidUnsubTotal: number;
  refundSubTotal: number;
  refundUnsubTotal: number;
  netPaidSubTotal: number;
  netPaidUnsubTotal: number;
  remainingSub: number;
  unavailableSub: number;
  unavailableUnsub: number;
  unavailableGradPlus: number;
  remainingUnsub: number;
  eligibleTermsCount: number;
  remainingTermsCount: number;
  termResults: TermResult[];
  totalFinalSub: number;
  totalFinalUnsub: number;
  verifySub: number;
  verifyUnsub: number;
  warnings: string[];
  recalcHistory: RecalcEvent[];
  loanPeriodScope: LoanPeriodScope;
  singleTermPaymentPeriod?: TermKey;
  singleTermScopeValid: boolean;
  grossAmountBasis: boolean;
  /** v19 - Award Year & SOR applicability. */
  awardYear: "2025-26" | "2026-27";
  sorApplicable: boolean;
  currentSorReduction: boolean;
  effectiveDistributionModel: DistributionModel;
  loanLimitException: boolean;
  /** v19 - Grad PLUS bucket aggregates. */
  coa: number;
  otherAid: number;
  requestedGradPlus: number;
  initialGradPlus: number;
  reducedGradPlus: number;
  gradPlusBasisConflict?: {
    /** The method in use: it sizes reducedGradPlus and every term payout. */
    primary: GradPlusEstimate;
    alternate: GradPlusEstimate;
    status: "Conflict";
  };
  paidGradPlusTotal: number;
  refundGradPlusTotal: number;
  netPaidGradPlusTotal: number;
  remainingGradPlus: number;
  totalFinalGradPlus: number;
  verifyGradPlus: number;
  /** Per-term cap diagnostic = reducedAnnual ÷ active term count (spec §4.8). */
  perTermCapSub: number;
  /** Informational active-term average, not an eligibility or payment cap. */
  perTermCapUnsub: number;
  perTermCapGradPlus: number;
  /** True when the OBBB table is still mirroring Legacy values (drives banner). */
  obbbTableIsPlaceholder: boolean;
  childAllocations?: ChildAllocationResult;
  /** V56 trace fields consumed by REST, MCP, and the student projection. */
  calculationStages?: Array<{
    id: string;
    label: string;
    input?: Record<string, unknown>;
    output?: Record<string, unknown>;
  }>;
  modeledInputs?: string[];
  notModeledChecks?: string[];
}

export const TERM_ORDER: TermKey[] = [
  "term1",
  "winter1",
  "term2",
  "winter2",
  "term3",
  "term4",
  "summer1",
  "summer2",
];

export const TERM_LABELS: Record<TermKey, string> = {
  term1: "Fall",
  term2: "Spring",
  term3: "Term 3",
  term4: "Term 4",
  summer1: "Summer 1",
  summer2: "Summer 2",
  winter1: "Winter 1",
  winter2: "Winter 2",
};

export function defaultTerm(key: TermKey): TermInput {
  return {
    key,
    label: TERM_LABELS[key],
    enabled: false,
    ftCredits: 12,
    enrolledCredits: 0,
    disbursed: false,
    actualCredits: null,
    paidSub: null,
    paidUnsub: null,
    refundSub: null,
    refundUnsub: null,
    coaCapSub: 0,
    coaCapUnsub: 0,
    paidGradPlus: null,
    refundGradPlus: null,
    coaCapGradPlus: 0,
  };
}

export function defaultInputs(): SORInputs {
  const terms = {} as Record<TermKey, TermInput>;
  TERM_ORDER.forEach((k) => (terms[k] = defaultTerm(k)));
  terms.term1.enabled = true;
  terms.term1.ftCredits = 12;
  terms.term1.enrolledCredits = 12;
  terms.term2.enabled = true;
  terms.term2.ftCredits = 12;
  terms.term2.enrolledCredits = 12;
  terms.term3.enabled = true;
  terms.term3.ftCredits = 12;
  terms.term3.enrolledCredits = 12;

  const lim = lookupLimits("g1", "dependent");

  return {
    viewMode: "plan",
    calType: 1,
    calendarCategory: "standardTerm",
    programLevel: "undergraduate",
    summerPosition: "none",
    ayType: "SAY",
    loanPeriodScope: "annualMultiTerm",
    singleTermPaymentPeriod: undefined,
    numStandardTerms: 3,
    includeSummer1: false,
    includeSummer2: false,
    includeWinter1: false,
    includeWinter2: false,
    ayFtCredits: 36,
    gradeLevel: "g1",
    dependency: "dependent",
    parentPlusDenied: false,
    parentPlusAggregateUsed: null,
    overrideLimits: false,
    annualNeed: 10000,
    subStatutory: lim.sub,
    unsubStatutory: lim.unsub,
    distributionModel: "equal",
    applySubUnsubShift: true,
    applyDoubleReduction: false,
    countLthtInAyPct: true,
    terms,
    awardYear: "2026-27",
    loanLimitException: false,
    coa: 10000,
    otherAid: 0,
    requestedGradPlus: 0,
    childTerms: {
      count: 0,
      allocationMethod: "byChildCredits",
      parents: {},
    },
    feeSubUnsubPercent: 1.057,
    feeGradPlusPercent: 4.228,
    traditionalProrationApplies: false,
    ayDenominatorVerified: false,
  };
}

// Normalize binary floating-point noise before Excel-compatible half-up rounding.
export const roundDollarHalfUp = (n: number) => Math.round(Number(n.toPrecision(12)));
const round = roundDollarHalfUp;
const round2 = (n: number) => round(n * 100) / 100;
const netAmount = (paid: number | null, refund: number | null) =>
  Math.max(0, (paid ?? 0) - (refund ?? 0));

/** True if the user has explicitly entered a Sub paid/refund value for this term.
 *  `null` = blank (not entered) and is intentionally NOT treated as activity. */
function hasSubHistory(term: TermInput) {
  return term.paidSub !== null || term.refundSub !== null;
}

/** True if the user has explicitly entered an Unsub paid/refund value for this term. */
function hasUnsubHistory(term: TermInput) {
  return term.paidUnsub !== null || term.refundUnsub !== null;
}

/** TC-002: explicit zero is history, a blank is not. Locks remain per loan. */
export function hasHistoricalActivity(term: TermInput) {
  return term.disbursed || hasSubHistory(term) || hasUnsubHistory(term) ||
    term.paidGradPlus != null || term.refundGradPlus != null;
}

function historicalCredits(term: TermInput) {
  return hasHistoricalActivity(term) ? (term.actualCredits ?? term.enrolledCredits) : term.enrolledCredits;
}

export function activeKeys(inp: SORInputs): TermKey[] {
  // Standard terms = first N of [term1..term4] in standard order, but we
  // interleave winter terms in TERM_ORDER for display. activeKeys returns
  // them in display order so the matrix matches v18's column layout.
  const standardSet = new Set<TermKey>(
    (["term1", "term2", "term3", "term4"] as TermKey[]).slice(0, inp.numStandardTerms),
  );
  const optional: Record<TermKey, boolean> = {
    summer1: inp.includeSummer1,
    summer2: inp.includeSummer2,
    winter1: inp.includeWinter1,
    winter2: inp.includeWinter2,
    term1: false,
    term2: false,
    term3: false,
    term4: false,
  };
  return TERM_ORDER.filter((k) => (standardSet.has(k) || optional[k]) && inp.terms[k]?.enabled);
}

/** Split annual into N equal whole-dollar shares with a deterministic residual. */
function equalShares(annual: number, n: number, residualToFirst = false): number[] {
  if (n <= 0) return [];
  const base = Math.floor(annual / n);
  const out = new Array(n).fill(base);
  if (residualToFirst) {
    out[0] = annual - base * (n - 1);
  } else {
    out[n - 1] = annual - base * (n - 1);
  }
  return out;
}

/** Proportional shares weighted by term FT credit hours; last term absorbs remainder. */
function proportionalShares(annual: number, weights: number[]): number[] {
  const total = weights.reduce((s, w) => s + w, 0);
  if (total <= 0 || weights.length === 0) return weights.map(() => 0);
  const out = weights.map((w) => Math.floor((annual * w) / total));
  const used = out.reduce((s, v) => s + v, 0);
  if (out.length > 0) out[out.length - 1] += annual - used;
  return out;
}

function distributeRunningPoolDetailed(
  annual: number,
  termsInOrder: TermInput[],
  eligible: boolean[],
  locked: Array<number | null>,
  distributionModel: DistributionModel,
  weights: number[],
  residualToFirst = false,
): { share: number[]; calc: number[]; unavailable: number } {
  const share = new Array(termsInOrder.length).fill(0);
  const calc = new Array(termsInOrder.length).fill(0);
  let remainingPool = Math.max(0, annual);
  // R-035: reserve the unavailable portion before any balance-forward rounding.
  // Already paid periods are anchored, not newly denied payments.
  let unavailable = 0;
  if (distributionModel === "proportional") {
    let total = 0;
    let held = 0;
    let anchored = 0;
    termsInOrder.forEach((term, i) => {
      if (!term.enabled) return;
      const weight = Math.max(0, weights[i] || 0);
      total += weight;
      if (locked[i] != null) anchored += Math.max(0, locked[i] ?? 0);
      else if (!eligible[i]) held += weight;
    });
    if (held > 0) {
      unavailable = Math.min(Math.max(0, annual - anchored),
        annual - round(annual * (total - held) / total));
      remainingPool -= unavailable;
    }
  }

  for (let i = 0; i < termsInOrder.length; i++) {
    if (!termsInOrder[i]?.enabled) continue;

    const lockedAmount = locked[i];
    if (lockedAmount != null) {
      const anchored = Math.max(0, lockedAmount);
      share[i] = anchored;
      calc[i] = anchored;
      remainingPool = Math.max(0, remainingPool - anchored);
      continue;
    }

    if (!eligible[i]) continue;

    const remainingEligibleIdx: number[] = [];
    for (let j = i; j < termsInOrder.length; j++) {
      if (termsInOrder[j]?.enabled && locked[j] == null && eligible[j]) {
        remainingEligibleIdx.push(j);
      }
    }
    if (remainingEligibleIdx.length === 0) continue;

    const isLast = remainingEligibleIdx[remainingEligibleIdx.length - 1] === i;
    let payout = 0;

    if (distributionModel === "proportional") {
      const totalWeight = remainingEligibleIdx.reduce(
        (sum, j) => sum + Math.max(0, weights[j] || 0),
        0,
      );
      const currentWeight = Math.max(0, weights[i] || 0);
      payout =
        isLast || totalWeight <= 0
          ? remainingPool
          : round((remainingPool * currentWeight) / totalWeight);
    } else {
      const isFirst = remainingEligibleIdx[0] === i;
      payout =
        (residualToFirst && isFirst) || (!residualToFirst && isLast)
          ? remainingPool -
            Math.floor(remainingPool / remainingEligibleIdx.length) *
              (remainingEligibleIdx.length - 1)
          : Math.floor(remainingPool / remainingEligibleIdx.length);
    }

    share[i] = payout;
    calc[i] = payout;
    remainingPool -= payout;
  }

  return { share, calc, unavailable };
}

function distributeRemainingPool(
  annual: number,
  termsInOrder: TermInput[],
  eligible: boolean[],
  locked: Array<number | null>,
  distributionModel: DistributionModel,
  weights: number[],
  residualToFirst = false,
): number[] {
  return distributeRunningPoolDetailed(
    annual,
    termsInOrder,
    eligible,
    locked,
    distributionModel,
    weights,
    residualToFirst,
  ).calc;
}

function computeIntensityPct(termsInOrder: TermInput[], effectiveCredits: number[]): number[] {
  return termsInOrder.map((t, i) => {
    if (!t.enabled || t.ftCredits <= 0) return 0;
    return Math.max(0, effectiveCredits[i] || 0) / t.ftCredits;
  });
}

export function qualifyingParentPlusDenial(inp: SORInputs): boolean {
  if (!(inp.parentPlusDenied || inp.parentPlusExceptional) || inp.dependency !== "dependent" || isGradOrProf(inp.gradeLevel)) {
    return false;
  }
  if (inp.awardYear === "2025-26" || inp.loanLimitException === true) return true;
  return typeof inp.parentPlusAggregateUsed === "number" && inp.parentPlusAggregateUsed < 65000;
}

function computeDisplayRows(args: {
  annual: number;
  termsInOrder: TermInput[];
  eligible: boolean[];
  locked: Array<number | null>;
  distributionModel: DistributionModel;
  weights: number[];
  residualToFirst?: boolean;
}) {
  const { annual, termsInOrder, eligible, locked, distributionModel, weights, residualToFirst } =
    args;
  return distributeRunningPoolDetailed(
    annual,
    termsInOrder,
    eligible,
    locked,
    distributionModel,
    weights,
    residualToFirst,
  );
}

/** Compute Steps 2-5 for a snapshot (used by both plan + disbursement-walker).
 *  When `countLthtInAyPct` is true, below-half-time terms still contribute their
 *  credits to the AY% numerator (per 4/15 VFG) but remain ineligible for any
 *  disbursement. */
function limitedAmount(value: number, ceiling?: number, request?: number) {
  return Math.min(value, Math.floor(ceiling ?? Infinity), Math.floor(request ?? Infinity));
}

function remainingReducedCombined(sub: number, unsub: number, pct: number, combined?: number) {
  if (combined == null) return Infinity;
  const reduced = Math.min(Math.floor(combined), round((sub + unsub) * pct));
  return Math.max(0, reduced - limitedAmount(round(sub * pct), sub));
}

function effectiveSubCeiling(limits: LoanConstraints | undefined, base: number) {
  return limits?.combined != null && limits.reallocateSubRoom ? base : limits?.sub;
}

function computeSnapshot(
  termsInOrder: TermInput[],
  effectiveCreditsBy: (t: TermInput) => number,
  ayFtUsed: number,
  initialSub: number,
  initialUnsub: number,
  countLthtInAyPct: boolean,
  distributionModel: DistributionModel,
  sorApplies: boolean,
  residualToFirst = false,
  limits?: LoanConstraints,
): {
  ayPctRaw: number;
  ayPctRounded: number;
  annualSub: number;
  annualUnsub: number;
  shareSub: number[];
  shareUnsub: number[];
  termPctRaw: number[];
  eligible: boolean[];
  termSub: number[];
  termUnsub: number[];
} {
  const eligible = termsInOrder.map((t) => {
    const half = t.ftCredits / 2;
    return t.enabled && half > 0 && effectiveCreditsBy(t) >= half;
  });
  const enrolledSum = termsInOrder.reduce((s, t, i) => {
    const c = effectiveCreditsBy(t);
    if (eligible[i]) return s + c;
    if (countLthtInAyPct && t.enabled && c > 0) return s + c;
    return s;
  }, 0);
  const ayPctRaw = ayFtUsed > 0 ? enrolledSum / ayFtUsed : 0;
  const ayPctRounded = sorApplies ? Math.min(1, round(ayPctRaw * 100) / 100) : 1;
  const annualSub = limitedAmount(round(initialSub * ayPctRounded), effectiveSubCeiling(limits, initialSub), limits?.requestedSub);
  const annualUnsub = limitedAmount(round(initialUnsub * ayPctRounded), Math.min(
    limits?.unsub ?? Infinity, remainingReducedCombined(initialSub, initialUnsub, ayPctRounded, limits?.combined),
  ), limits?.requestedUnsub);

  // Step 3 - per-term SHARE across all enabled terms. Historical anchoring
  // and balance-forward catch-up are reconciled later in distributeRemainingPool.
  const enabledIdx = termsInOrder.map((_, i) => i).filter((i) => termsInOrder[i].enabled);
  const enabledCount = enabledIdx.length;

  let shareSubFlat: number[] = [];
  let shareUnsubFlat: number[] = [];
  if (enabledCount > 0) {
    if (distributionModel === "proportional") {
      const weights = enabledIdx.map((i) => termsInOrder[i].ftCredits || 0);
      shareSubFlat = proportionalShares(annualSub, weights);
      shareUnsubFlat = proportionalShares(annualUnsub, weights);
    } else {
      shareSubFlat = equalShares(annualSub, enabledCount, residualToFirst);
      shareUnsubFlat = equalShares(annualUnsub, enabledCount, residualToFirst);
    }
  }
  const shareSub: number[] = new Array(termsInOrder.length).fill(0);
  const shareUnsub: number[] = new Array(termsInOrder.length).fill(0);
  enabledIdx.forEach((termIdx, k) => {
    shareSub[termIdx] = shareSubFlat[k];
    shareUnsub[termIdx] = shareUnsubFlat[k];
  });
  const termPctRaw = termsInOrder.map((t) =>
    t.ftCredits > 0 ? effectiveCreditsBy(t) / t.ftCredits : 0,
  );
  const weights = termsInOrder.map((t) => Math.max(0, effectiveCreditsBy(t) || 0));
  const unlocked = new Array<number | null>(termsInOrder.length).fill(null);
  const subDistribution = distributeRunningPoolDetailed(
    annualSub,
    termsInOrder,
    eligible,
    unlocked,
    distributionModel,
    weights,
    residualToFirst,
  );
  const unsubDistribution = distributeRunningPoolDetailed(
    annualUnsub,
    termsInOrder,
    eligible,
    unlocked,
    distributionModel,
    weights,
    residualToFirst,
  );

  return {
    ayPctRaw,
    ayPctRounded,
    annualSub,
    annualUnsub,
    shareSub: subDistribution.share,
    shareUnsub: unsubDistribution.share,
    termPctRaw,
    eligible,
    termSub: subDistribution.calc,
    termUnsub: unsubDistribution.calc,
  };
}

/** v18 splits one annualNeed into Sub + Unsub need.
 *  When overrideLimits is on, callers may have a separate path; here we just
 *  derive the canonical split. */
export function splitNeed(
  annualNeed: number,
  subStat: number,
  unsubStat: number,
): { subNeed: number; unsubNeed: number } {
  const subNeed = Math.max(0, Math.min(annualNeed, subStat));
  const unsubNeed = Math.max(0, Math.min(annualNeed - subNeed, unsubStat));
  return { subNeed, unsubNeed };
}

/**
 * Resolve the statutory caps the engine should actually use.
 *
 * - When `overrideLimits` is false, ALWAYS derive caps from the lookup table
 *   (grade level, dependency, optional PLUS-denial uplift) - never trust
 *   stale `inp.subStatutory` / `inp.unsubStatutory` values that may have
 *   been left over from a prior scenario load.
 * - When `overrideLimits` is true, honor the manual caps the user typed in.
 *
 * This is the single source of truth for Step 1 baselines and the combined
 * limit (Combined Limit Shifting Rule, 34 CFR 685.203).
 */
export function resolveCaps(inp: SORInputs): {
  sub: number;
  unsub: number;
  combined: number;
} {
  if (inp.overrideLimits) {
    const sub = Math.max(0, inp.subStatutory);
    const unsub = Math.max(0, inp.unsubStatutory);
    return { sub, unsub, combined: sub + unsub };
  }
  // v19 - Loan Limit Exception (grandfathered) flag selects which table to use.
  // LLE = true → Legacy table; LLE = false → OBBB table (currently a Legacy mirror).
  const useLegacy = inp.loanLimitException !== false; // default true (legacy) when undefined
  const lim = lookupLimits(inp.gradeLevel, inp.dependency, qualifyingParentPlusDenial(inp), useLegacy);
  return { sub: lim.sub, unsub: lim.unsub, combined: lim.sub + lim.unsub };
}

// R-015/046: apply validated loan-specific ceilings to the ordinary split.
// A shared ceiling that cannot be allocated uniquely requires school input.
export function constrainedBases(inp: SORInputs, single: boolean) {
  const caps = resolveCaps(inp);
  const room = Math.max(0, (inp.coa ?? 0) - (inp.otherAid ?? 0));
  const need = Math.max(0, Math.min(caps.sub, inp.annualNeed));
  const scopedNeed = single ? Math.min(caps.sub / 2, inp.loanPeriodNeed ?? need / 2) : need;
  const ordinarySub = Math.min(scopedNeed, room);
  const budget = Math.min(caps.combined / (single ? 2 : 1), room);
  const ordinaryUnsub = budget - ordinarySub;
  const limits = inp.constraints;
  const shared = limits?.combined ?? Infinity;
  const sub = Math.min(ordinarySub, limits?.sub ?? Infinity, shared);
  const unsub = Math.min(
    limits?.reallocateSubRoom ? Math.min(budget, shared) - sub : ordinaryUnsub,
    limits?.unsub ?? Infinity,
    shared,
  );
  const unresolved = sub + unsub > shared + 1e-8;
  return unresolved ? { sub: 0, unsub: 0, unresolved } : { sub, unsub, unresolved };
}

// R-012: unknown facts are not evidence of a BBAY 3 exclusion.
export function calendarGate({calendarCategory: category, ayType, calType}:
  Pick<SORInputs, "calendarCategory" | "ayType" | "calType">) {
  const nonSE9W = category === "nonstandardNonSE9W";
  const excluded = category === "nontermCreditHour" || category === "clockHour";
  const inconsistent = (nonSE9W && (ayType !== "BBAY3" || calType !== 3))
    || (ayType === "BBAY3" && !nonSE9W && !excluded && category !== "subscription")
    || (calType <= 2 && category && category !== "standardTerm")
    || (calType === 3 && category !== "nonstandardEqualNineWeeks" && !nonSE9W)
    || (calType === 4 && !excluded && category !== "subscription");
  const status = inconsistent ? "review_required" : nonSE9W || excluded ? "not_required"
    : category === "subscription" ? "blocked" : null;
  if (!status) return null;
  const message = status === "not_required"
    ? "SOR is not required for this confirmed calendar (FSA Handbook, Vol. 8 Ch. 4)."
    : "Confirm the program calendar, term length and academic year type with the school.";
  return {
    status, canCalculate: false,
    ...(status === "not_required" ? {sorApplicable:false} : {}),
    reviewReasons:[message],
    ...(status !== "not_required" ? { nextQuestions: [category === "subscription"
      ? "Can your school confirm the subscription calendar type, payment period number and completion requirements?"
      : "Which calendar type applies: standard terms, substantially equal terms of at least nine weeks, other nonstandard terms, nonterm credit hours, clock hours or subscription?"] } : {}),
    contract: { authoritative:false, calculationStatus:status },
  };
}

export function calculateSOR(inp: SORInputs): SORResults {
  if (!inp.countLthtInAyPct || inp.applyDoubleReduction) {
    throw new Error("Unsupported SOR policy toggle; count LTHT credits and apply one SOR reduction.");
  }
  const warnings: string[] = [];
  const awardYear: "2025-26" | "2026-27" = inp.awardYear ?? "2026-27";
  const traditionalProrationApplies = inp.traditionalProrationApplies === true;
  const excludedCalendar = calendarGate(inp) !== null;
  const sorApplicable = awardYear === "2026-27" && !traditionalProrationApplies && !excludedCalendar;
  if ((inp.calType === 3 || inp.calType === 4) && !inp.calendarCategory) {
    warnings.push(
      `Academic Calendar ${inp.calType} needs a specific calendar category before SOR applicability can be confirmed.`,
    );
  }
  if (inp.calendarCategory === "nonstandardNeedsReview" || inp.calendarCategory === "subscription") {
    warnings.push("This calendar category needs school review before the SOR result can be used for awarding.");
  }
  if (isGradOrProf(inp.gradeLevel) && inp.programLevel === "undergraduate") {
    warnings.push(
      "Grade Level is graduate/professional but Program Level is Undergraduate - review.",
    );
  }

  const allKeys = activeKeys(inp);
  const loanPeriodScope = inp.loanPeriodScope ?? "annualMultiTerm";
  const selectedSingleTerm = inp.singleTermPaymentPeriod ??
    (allKeys.length === 1 ? allKeys[0] : undefined);
  const keys = loanPeriodScope === "singleTerm"
    ? selectedSingleTerm && allKeys.includes(selectedSingleTerm) ? [selectedSingleTerm] : []
    : allKeys;
  const ordered = keys.map((k) => inp.terms[k]);
  const singleTermScopeValid = loanPeriodScope !== "singleTerm" || ordered.length === 1;
  if (loanPeriodScope === "singleTerm" && !singleTermScopeValid) {
    warnings.push(
      "Select an enabled single-term loan payment period without changing the academic-year term count.",
    );
  }
  if (inp.viewMode === "disbursement") {
    for (const term of ordered) {
      if (hasHistoricalActivity(term) && term.actualCredits === null) {
        warnings.push(`Actual credits are required for paid ${term.label} before recalculating a later disbursement.`);
      }
    }
  }
  if (inp.parentPlusDenied && inp.dependency === "dependent" && !isGradOrProf(inp.gradeLevel)
    && awardYear === "2026-27" && inp.loanLimitException !== true
    && inp.parentPlusAggregateUsed == null) {
    warnings.push("Parent PLUS aggregate used is required to determine additional dependent Unsubsidized eligibility.");
  }

  // STEP 1 - derive Sub / Unsub baselines per FSA spec §1 (Combined Limit / Shifting Rule).
  //   A. Subsidized_Max + Base_Unsub_Max = Total_Combined_Limit
  //   B. Actual_Sub_Initial   = MIN(Annual_Need, Subsidized_Max)        (need-based)
  //   C. Actual_Unsub_Initial = Total_Combined_Limit - Actual_Sub_Initial (NON-need-based;
  //      the unsub bucket absorbs whatever sub did not consume of the combined cap).
  //
  // CRITICAL: use resolveCaps() so we always honor the lookup table when
  // `overrideLimits` is false - never trust raw inp.subStatutory/unsubStatutory
  // (those may be stale from a prior scenario load and hide the combined-limit
  // shifting rule).
  const caps = resolveCaps(inp);
  const { subNeed, unsubNeed } = splitNeed(inp.annualNeed, caps.sub, caps.unsub);
  const combinedLimit = caps.combined;
  const {sub: subBaseline, unsub: unsubBaseline} = constrainedBases(inp, false);
  const useLegacy = inp.loanLimitException !== false;
  const lookup = lookupLimits(inp.gradeLevel, inp.dependency, qualifyingParentPlusDenial(inp), useLegacy);
  const additionalUnsubBase =
    !inp.overrideLimits && qualifyingParentPlusDenial(inp)
      ? lookup.additionalUnsub
      : 0;
  const unsubBaselineEff = unsubBaseline;

  // Single-term scope uses half of the annual eligibility before the
  // term-level SOR percentage. Do not reuse the annual COA-capped baseline,
  // because that would cap annual eligibility to the term COA and then halve
  // it again. Apply the single-term COA once after the annual half-cap is
  // established.
  const {sub: singleTermSubPreSORBase, unsub: singleTermUnsubPreSORBase} = constrainedBases(inp, true);

  const sumOfTermFT = ordered.reduce((s, t) => s + t.ftCredits, 0);
  const ayFtUsed = loanPeriodScope === "singleTerm"
    ? sumOfTermFT
    : inp.ayFtCredits > 0 ? inp.ayFtCredits : sumOfTermFT;

  const isDisbursementMode = inp.viewMode === "disbursement";
  const recalcHistory: RecalcEvent[] = [];

  const finalSubByKey: Record<string, number> = {};
  const finalUnsubByKey: Record<string, number> = {};
  const adjustmentSubByKey: Record<string, number> = {};
  const adjustmentUnsubByKey: Record<string, number> = {};
  ordered.forEach((t) => {
    finalSubByKey[t.key] = 0;
    finalUnsubByKey[t.key] = 0;
    adjustmentSubByKey[t.key] = 0;
    adjustmentUnsubByKey[t.key] = 0;
  });

  const effectiveCreditsBy = (t: TermInput) =>
    isDisbursementMode && hasHistoricalActivity(t) ? historicalCredits(t) : t.enrolledCredits;

  const currentEligible = ordered.map((t) => {
    const half = t.ftCredits / 2;
    return t.enabled && half > 0 && effectiveCreditsBy(t) >= half;
  });
  const currentEnrolledSum = ordered.reduce((sum, t, i) => {
    const credits = effectiveCreditsBy(t);
    if (currentEligible[i]) return sum + credits;
    if (t.enabled && credits > 0) return sum + credits;
    return sum;
  }, 0);
  const currentSorPct = sorApplicable
    ? Math.min(
        1,
        round(
          (currentEnrolledSum /
            (loanPeriodScope === "singleTerm" && ordered.length === 1
              ? ordered[0].ftCredits
              : ayFtUsed)) *
            100,
        ) / 100,
      )
    : 1;
  const currentSorReduction = sorApplicable && currentSorPct < 1;
  const effectiveDistributionModel: DistributionModel =
    loanPeriodScope === "singleTerm" || !currentSorReduction ? "equal" : inp.distributionModel;
  const residualToFirst = !currentSorReduction;

  const reductionBasesFor = (creditsFn: (t: TermInput) => number) => {
    if (loanPeriodScope !== "singleTerm") {
      return { sub: subBaseline, unsub: unsubBaselineEff };
    }
    if (!singleTermScopeValid || ordered.length !== 1) {
      return { sub: 0, unsub: 0 };
    }
    const term = ordered[0];
    const credits = creditsFn(term);
    if (credits < term.ftCredits / 2) {
      return { sub: 0, unsub: 0 };
    }
    return { sub: singleTermSubPreSORBase, unsub: singleTermUnsubPreSORBase };
  };

  const runSnapshot = (creditsFn: (t: TermInput) => number) => {
    const reductionBases = reductionBasesFor(creditsFn);
    const snapshotAyFt =
      loanPeriodScope === "singleTerm" && singleTermScopeValid && ordered.length === 1
        ? ordered[0].ftCredits
        : ayFtUsed;
    const first = computeSnapshot(
      ordered,
      creditsFn,
      snapshotAyFt,
      reductionBases.sub,
      reductionBases.unsub,
      inp.countLthtInAyPct,
      effectiveDistributionModel,
      sorApplicable,
      residualToFirst,
      inp.constraints,
    );
    if (!inp.applyDoubleReduction || loanPeriodScope === "singleTerm")
      return { snap: first, reduced: false };
    const pct = first.ayPctRounded;
    const subNeedReduced = Math.min(subNeed, round(subNeed * pct));
    const unsubNeedReduced = Math.min(unsubNeed, round(unsubNeed * pct));
    const subBaseline2 = Math.min(caps.sub, subNeedReduced);
    const unsubBaseline2 = Math.max(0, combinedLimit - subBaseline2);
    if (subBaseline2 === subBaseline && unsubBaseline2 === unsubBaselineEff) {
      return { snap: first, reduced: false };
    }
    const second = computeSnapshot(
      ordered,
      creditsFn,
      snapshotAyFt,
      subBaseline2,
      unsubBaseline2,
      inp.countLthtInAyPct,
      effectiveDistributionModel,
      sorApplicable,
      residualToFirst,
    );
    return { snap: second, reduced: true };
  };

  if (!isDisbursementMode) {
    const { snap } = runSnapshot((t) => t.enrolledCredits);
    ordered.forEach((t, i) => {
      finalSubByKey[t.key] = snap.termSub[i];
      finalUnsubByKey[t.key] = snap.termUnsub[i];
    });

    return assemble({
      inp,
      ordered,
      ayFtUsed,
      subNeed,
      unsubNeed,
      subBaseline,
      unsubBaseline,
      additionalUnsubBase,
      caps,
      finalSubByKey,
      finalUnsubByKey,
      adjustmentSubByKey,
      adjustmentUnsubByKey,
      effectiveCreditsBy,
      recalcHistory,
      warnings,
      finalSnap: snap,
      singleTermSubPreSORBase,
      singleTermUnsubPreSORBase,
      currentSorReduction,
      effectiveDistributionModel,
      residualToFirst,
    });
  }

  // ----- Disbursement mode walker -----
  const weightsFor = (creditsFn: (t: TermInput) => number) =>
    ordered.map((t) => Math.max(0, creditsFn(t) || 0));
  const creditModeAt = (lockedThrough: number) => (term: TermInput) => {
    const idx = ordered.findIndex((x) => x.key === term.key);
    return idx <= lockedThrough && hasHistoricalActivity(ordered[idx])
      ? historicalCredits(ordered[idx])
      : ordered[idx].enrolledCredits;
  };

  const plannedSnap = runSnapshot((t) => t.enrolledCredits).snap;
  let prevSnap = plannedSnap;

  for (let i = 0; i < ordered.length; i++) {
    const t = ordered[i];
    if (!hasHistoricalActivity(t)) continue;

    const newSnap = runSnapshot(creditModeAt(i)).snap;
    // CRITICAL: lock Sub and Unsub INDEPENDENTLY. Entering Paid Sub must NOT
    // anchor Unsub at $0 just because the Unsub field is still blank, and vice
    // versa. A bucket is only locked if THAT bucket has explicit user input.
    const lockedSub = ordered.map((term, idx) =>
      hasSubHistory(term) && idx <= i ? netAmount(term.paidSub, term.refundSub) : null,
    );
    const lockedUnsub = ordered.map((term, idx) =>
      hasUnsubHistory(term) && idx <= i ? netAmount(term.paidUnsub, term.refundUnsub) : null,
    );
    const distributedSub = distributeRemainingPool(
      newSnap.annualSub,
      ordered,
      newSnap.eligible,
      lockedSub,
      effectiveDistributionModel,
      weightsFor(creditModeAt(i)),
      residualToFirst,
    );
    const distributedUnsub = distributeRemainingPool(
      newSnap.annualUnsub,
      ordered,
      newSnap.eligible,
      lockedUnsub,
      effectiveDistributionModel,
      weightsFor(creditModeAt(i)),
      residualToFirst,
    );

    ordered.forEach((term, idx) => {
      finalSubByKey[term.key] = distributedSub[idx];
      finalUnsubByKey[term.key] = distributedUnsub[idx];
    });

    const paidSubLocked = netAmount(t.paidSub, t.refundSub);
    const paidUnsubLocked = netAmount(t.paidUnsub, t.refundUnsub);
    const adjSub = newSnap.termSub[i] - paidSubLocked;
    const adjUnsub = newSnap.termUnsub[i] - paidUnsubLocked;

    let appliedTo: TermKey | null = null;
    for (let j = i + 1; j < ordered.length; j++) {
      if (!ordered[j].disbursed && newSnap.eligible[j]) {
        appliedTo = ordered[j].key;
        adjustmentSubByKey[appliedTo] += distributedSub[j] - newSnap.termSub[j];
        adjustmentUnsubByKey[appliedTo] += distributedUnsub[j] - newSnap.termUnsub[j];
        break;
      }
    }

    recalcHistory.push({
      trigger: t.key,
      triggerLabel: t.label,
      beforeAyPct: prevSnap.ayPctRounded,
      afterAyPct: newSnap.ayPctRounded,
      beforeAnnualSub: prevSnap.annualSub,
      afterAnnualSub: newSnap.annualSub,
      beforeAnnualUnsub: prevSnap.annualUnsub,
      afterAnnualUnsub: newSnap.annualUnsub,
      appliedToTerm: appliedTo,
      adjustmentSub: adjSub,
      adjustmentUnsub: adjUnsub,
      note:
        adjSub === 0 && adjUnsub === 0
          ? "Disbursement matched the recalculated plan - no adjustment."
          : appliedTo
            ? `Net adjustment of ${fmtCurrency(adjSub)} Sub / ${fmtCurrency(
                adjUnsub,
              )} carried into ${TERM_LABELS[appliedTo]} via the remaining-pool catch-up.`
            : `Adjustment of ${fmtCurrency(adjSub)} Sub / ${fmtCurrency(
                adjUnsub,
              )} - no remaining eligible term to apply against.`,
    });
    prevSnap = newSnap;
  }

  const finalSnap = runSnapshot((t) =>
    hasHistoricalActivity(t) ? historicalCredits(t) : t.enrolledCredits,
  ).snap;
  const finalLockedSub = ordered.map((t) =>
    hasSubHistory(t) ? netAmount(t.paidSub, t.refundSub) : null,
  );
  const finalLockedUnsub = ordered.map((t) =>
    hasUnsubHistory(t) ? netAmount(t.paidUnsub, t.refundUnsub) : null,
  );
  const finalDistributedSub = distributeRemainingPool(
    finalSnap.annualSub,
    ordered,
    finalSnap.eligible,
    finalLockedSub,
    effectiveDistributionModel,
    weightsFor((t) => (hasHistoricalActivity(t) ? historicalCredits(t) : t.enrolledCredits)),
    residualToFirst,
  );
  const finalDistributedUnsub = distributeRemainingPool(
    finalSnap.annualUnsub,
    ordered,
    finalSnap.eligible,
    finalLockedUnsub,
    effectiveDistributionModel,
    weightsFor((t) => (hasHistoricalActivity(t) ? historicalCredits(t) : t.enrolledCredits)),
    residualToFirst,
  );
  ordered.forEach((t, i) => {
    finalSubByKey[t.key] = finalDistributedSub[i];
    finalUnsubByKey[t.key] = finalDistributedUnsub[i];
  });

  return assemble({
    inp,
    ordered,
    ayFtUsed,
    subNeed,
    unsubNeed,
    subBaseline,
    unsubBaseline,
    additionalUnsubBase,
    caps,
    finalSubByKey,
    finalUnsubByKey,
    adjustmentSubByKey,
    adjustmentUnsubByKey,
    effectiveCreditsBy,
    recalcHistory,
    warnings,
    finalSnap,
    singleTermSubPreSORBase,
    singleTermUnsubPreSORBase,
    currentSorReduction,
    effectiveDistributionModel,
    residualToFirst,
  });
}

function assemble(args: {
  inp: SORInputs;
  ordered: TermInput[];
  ayFtUsed: number;
  subNeed: number;
  unsubNeed: number;
  subBaseline: number;
  unsubBaseline: number;
  additionalUnsubBase: number;
  caps: { sub: number; unsub: number; combined: number };
  finalSubByKey: Record<string, number>;
  finalUnsubByKey: Record<string, number>;
  adjustmentSubByKey: Record<string, number>;
  adjustmentUnsubByKey: Record<string, number>;
  effectiveCreditsBy: (t: TermInput) => number;
  recalcHistory: RecalcEvent[];
  warnings: string[];
  finalSnap: ReturnType<typeof computeSnapshot>;
  singleTermSubPreSORBase: number;
  singleTermUnsubPreSORBase: number;
  currentSorReduction: boolean;
  effectiveDistributionModel: DistributionModel;
  residualToFirst: boolean;
}): SORResults {
  const {
    inp,
    ordered,
    ayFtUsed,
    subNeed,
    unsubNeed,
    subBaseline,
    unsubBaseline,
    additionalUnsubBase,
    caps,
    finalSubByKey,
    finalUnsubByKey,
    adjustmentSubByKey,
    adjustmentUnsubByKey,
    effectiveCreditsBy,
    recalcHistory,
    warnings,
    finalSnap,
    singleTermSubPreSORBase,
    singleTermUnsubPreSORBase,
    currentSorReduction,
    effectiveDistributionModel,
    residualToFirst,
  } = args;

  // v19 - Award Year gate: SOR only applies for "2026-27"+. For 2025-26
  // the SOR% effectively reverts to 100% so reduced limits = initial max.
  const awardYear: "2025-26" | "2026-27" = inp.awardYear ?? "2026-27";
  const traditionalProrationApplies = inp.traditionalProrationApplies === true;
  const sorApplicable = awardYear === "2026-27" && !traditionalProrationApplies
    && !calendarGate(inp);
  if (traditionalProrationApplies) {
    if (inp.programLevel === "undergraduate") {
      warnings.push(
        "Traditional 685.203 proration is active. SOR is suppressed to prevent double proration.",
      );
    } else {
      warnings.push(
        "Traditional 685.203 proration was selected for a non-undergraduate program. Verify applicability before relying on this result.",
      );
    }
  }
  const pct = sorApplicable ? finalSnap.ayPctRounded : 1;
  const loanPeriodScope = inp.loanPeriodScope ?? "annualMultiTerm";
  const singleTermScopeValid = loanPeriodScope !== "singleTerm" || ordered.length === 1;
  const singleTermEligible =
    loanPeriodScope === "singleTerm" &&
    singleTermScopeValid &&
    ordered.length === 1 &&
    effectiveCreditsBy(ordered[0]) >= ordered[0].ftCredits / 2;

  if (
    inp.distributionModel === "proportional" &&
    !currentSorReduction &&
    loanPeriodScope !== "singleTerm"
  ) {
    warnings.push(
      "Review: Proportional is not used because SOR is not reducing the current loan. Remaining allocation uses Equal.",
    );
  }

  const subStatBaseline = caps.sub;
  const unsubStatBaseline = caps.unsub;
  const subNeedAdjusted = inp.applyDoubleReduction
    ? Math.min(subNeed, round(subNeed * pct))
    : subNeed;
  const unsubNeedAdjusted = inp.applyDoubleReduction
    ? Math.min(unsubNeed, round(unsubNeed * pct))
    : unsubNeed;
  const doubleReductionApplied =
    inp.applyDoubleReduction && (subNeedAdjusted !== subNeed || unsubNeedAdjusted !== unsubNeed);

  const reductionSubBase =
    loanPeriodScope === "singleTerm"
      ? singleTermEligible
        ? singleTermSubPreSORBase
        : 0
      : subBaseline;
  const reductionUnsubBase =
    loanPeriodScope === "singleTerm"
      ? singleTermEligible
        ? singleTermUnsubPreSORBase
        : 0
      : unsubBaseline;
  const reducedSubRaw = round(reductionSubBase * pct);
  const reducedUnsubRaw = round(reductionUnsubBase * pct);
  const additionalUnsubReduced = round(additionalUnsubBase * pct);
  const limits = inp.constraints;
  const reducedSub = limitedAmount(reducedSubRaw, effectiveSubCeiling(limits, reductionSubBase), limits?.requestedSub);
  let reducedUnsub = reducedUnsubRaw;
  let shiftedToUnsub = 0;
  // The ordinary split already shifted unused need before constraints. Do
  // not refill the capped bucket from unused statutory room afterward.
  const budgetBinds = Math.max(0, (inp.coa ?? 0) - (inp.otherAid ?? 0)) < caps.combined;
  if (inp.applySubUnsubShift && loanPeriodScope !== "singleTerm" &&
      !budgetBinds && limits?.combined == null && limits?.sub == null && limits?.unsub == null) {
    const subStatCeiling = round(caps.sub * pct);
    const unsubStatCeiling = round(caps.unsub * pct);
    const subUnused = Math.max(0, subStatCeiling - reducedSubRaw);
    const unsubHeadroom = Math.max(0, unsubStatCeiling - reducedUnsubRaw);
    shiftedToUnsub = round(Math.min(subUnused, unsubHeadroom));
    reducedUnsub = reducedUnsubRaw + shiftedToUnsub;
  }
  reducedUnsub = limitedAmount(reducedUnsub, Math.min(
    limits?.unsub ?? Infinity, remainingReducedCombined(reductionSubBase, reductionUnsubBase, pct, limits?.combined),
  ), limits?.requestedUnsub);

  // v19 - Grad PLUS bucket (DLGP). Third parallel track alongside Sub/Unsub.
  // R-032: the request limits the reduced result, not the underlying COA gap.
  // Current public scope: 2026-27 Grad PLUS remains only in the legacy or
  // interim-exception lane. This engine does not model NSLDS aggregate or
  // lifetime remaining eligibility.
  const coa = Math.max(0, inp.coa ?? 0);
  const otherAid = Math.max(0, inp.otherAid ?? 0);
  const requestedGradPlus = Math.max(0, inp.requestedGradPlus ?? 0);
  const isGP = isGradOrProf(inp.gradeLevel);
  const gradPlusAllowed = isGP && (awardYear === "2025-26" || inp.loanLimitException === true);
  if (requestedGradPlus > 0 && isGP && awardYear === "2026-27" && inp.loanLimitException !== true) {
    warnings.push(
      "Grad PLUS is not calculated for non-grandfathered 2026-27 borrowers in this public SOR engine. Apply NSLDS aggregate and lifetime-limit checks outside this calculation.",
    );
  }
  if (requestedGradPlus > 0 && gradPlusAllowed) {
    warnings.push(
      "Grad PLUS output does not model OBBBA aggregate or lifetime remaining eligibility. Apply NSLDS limits before relying on the result.",
    );
  }
  const gradPlusGap = (unsubCounted: number) => gradPlusAllowed && requestedGradPlus > 0
    ? Math.min(limits?.gradPlus ?? Infinity, Math.max(0, coa - otherAid - reducedSub - unsubCounted))
    : 0;
  const faqGradPlusGap = gradPlusGap(reducedUnsub);
  const handbookGradPlusGap = gradPlusGap(reductionUnsubBase);
  // The two methods only differ when a 2026-27 reduction applies.
  const useHandbookBasis = inp.gradPlusBasis === "handbook" && awardYear === "2026-27" && pct < 1;
  const initialGradPlus = useHandbookBasis ? handbookGradPlusGap : faqGradPlusGap;
  // A single-term COA gap is already scoped to the loan period. Do not halve
  // it again. The SOR percentage is applied once after the gap is established.
  const gradPlusReductionBase = (gap: number) =>
    loanPeriodScope === "singleTerm" && !singleTermEligible ? 0 : gap;
  const capRequest = (gap: number) => limitedAmount(
    round(Math.min(gap, limits?.gradPlus ?? Infinity) * pct), limits?.gradPlus, requestedGradPlus,
  );
  const faqEstimate: GradPlusEstimate = {
    basis: "FAQ 19-20", amount: capRequest(gradPlusReductionBase(faqGradPlusGap)),
  };
  const handbookEstimate: GradPlusEstimate = {
    basis: "Handbook Vol. 8 Ch. 4", amount: capRequest(gradPlusReductionBase(handbookGradPlusGap)),
  };
  const [primaryEstimate, alternateEstimate] = useHandbookBasis
    ? [handbookEstimate, faqEstimate] : [faqEstimate, handbookEstimate];
  const reducedGradPlus = primaryEstimate.amount;
  const gradPlusBasisConflict = gradPlusAllowed && awardYear === "2026-27" &&
    pct < 1 && faqEstimate.amount !== handbookEstimate.amount
    ? { primary: primaryEstimate, alternate: alternateEstimate, status: "Conflict" as const }
    : undefined;
  if (gradPlusBasisConflict) {
    warnings.push(useHandbookBasis
      ? "Grad PLUS basis conflict: the Handbook method is in use. Review the FAQ 19-20 alternative before awarding."
      : "Grad PLUS basis conflict: FAQ 19-20 is shown first. Review the Handbook alternative before awarding.");
  }

  const enrolledSum = ordered.reduce((s, t, i) => {
    const credits = effectiveCreditsBy(t);
    return s + (finalSnap.eligible[i] || (inp.countLthtInAyPct && t.enabled && credits > 0)
      ? credits : 0);
  }, 0);

  const effectiveCredits = ordered.map((t) => effectiveCreditsBy(t));
  const intensityPct = computeIntensityPct(ordered, effectiveCredits);
  // Display lock: same independent rule. Sub anchors only if Sub was entered;
  // Unsub anchors only if Unsub was entered.
  const lockedSubDisplay = ordered.map((t) =>
    hasSubHistory(t) ? netAmount(t.paidSub, t.refundSub) : null,
  );
  const lockedUnsubDisplay = ordered.map((t) =>
    hasUnsubHistory(t) ? netAmount(t.paidUnsub, t.refundUnsub) : null,
  );
  const weights = ordered.map((t) => Math.max(0, effectiveCreditsBy(t) || 0));
  const displaySub = computeDisplayRows({
    annual: reducedSub,
    termsInOrder: ordered,
    eligible: finalSnap.eligible,
    locked: lockedSubDisplay,
    distributionModel: effectiveDistributionModel,
    weights,
    residualToFirst,
  });
  const displayUnsub = computeDisplayRows({
    annual: reducedUnsub,
    termsInOrder: ordered,
    eligible: finalSnap.eligible,
    locked: lockedUnsubDisplay,
    distributionModel: effectiveDistributionModel,
    weights,
    residualToFirst,
  });

  // Grad PLUS distribution - same balance-forward distributor as Sub/Unsub.
  const lockedGradPlusDisplay = ordered.map((t) =>
    t.paidGradPlus != null || t.refundGradPlus != null
      ? netAmount(t.paidGradPlus ?? null, t.refundGradPlus ?? null)
      : null,
  );
  const displayGradPlus = computeDisplayRows({
    annual: reducedGradPlus,
    termsInOrder: ordered,
    eligible: finalSnap.eligible,
    locked: lockedGradPlusDisplay,
    distributionModel: effectiveDistributionModel,
    weights,
    residualToFirst,
  });

  // Per-term cap diagnostic (informational, spec §4.8): reduced annual ÷ # active terms.
  const activeTermCount = ordered.length;
  const perTermCapSub = activeTermCount > 0 ? round2(reducedSub / activeTermCount) : 0;
  const perTermCapUnsub = activeTermCount > 0 ? round2(reducedUnsub / activeTermCount) : 0;
  const perTermCapGradPlus = activeTermCount > 0 ? round2(reducedGradPlus / activeTermCount) : 0;

  const termResults: TermResult[] = ordered.map((t, i) => {
    const eff = effectiveCreditsBy(t);
    const half = t.ftCredits / 2;
    const eligible = finalSnap.eligible[i];
    const calcSub = displaySub.calc[i];
    const calcUnsub = displayUnsub.calc[i];
    const calcGradPlus = displayGradPlus.calc[i];
    // Final = MIN(Step 5 Calc, COA cap). No averaging, no override -
    // Final must rigidly mirror the Step-5 output to preserve history anchoring.
    const cappedSub = lockedSubDisplay[i] !== null ? calcSub : limitedAmount(calcSub, t.coaCapSub || undefined);
    const cappedUnsub = lockedUnsubDisplay[i] !== null ? calcUnsub : limitedAmount(calcUnsub, t.coaCapUnsub || undefined);
    const coaCapGradPlus = t.coaCapGradPlus ?? 0;
    const cappedGradPlus = lockedGradPlusDisplay[i] !== null ? calcGradPlus : limitedAmount(calcGradPlus, coaCapGradPlus || undefined);
    const netPaidSub = Math.max(0, (t.paidSub || 0) - (t.refundSub || 0));
    const netPaidUnsub = Math.max(0, (t.paidUnsub || 0) - (t.refundUnsub || 0));
    const netPaidGradPlus = Math.max(0, (t.paidGradPlus || 0) - (t.refundGradPlus || 0));
    const termPct = t.ftCredits > 0 ? eff / t.ftCredits : 0;
    return {
      key: t.key,
      label: t.label,
      enabled: t.enabled,
      ftCredits: t.ftCredits,
      halfTime: half,
      enrolledCredits: t.enrolledCredits,
      effectiveCredits: eff,
      termPct,
      termPctCapped: Math.min(1, termPct),
      intensityPct: intensityPct[i],
      shareSub: displaySub.share[i],
      shareUnsub: displayUnsub.share[i],
      eligible,
      status: !t.enabled ? "off" : eligible ? "eligible" : "below_half_time",
      disbursed: t.disbursed,
      paidSub: t.paidSub ?? 0,
      paidUnsub: t.paidUnsub ?? 0,
      refundSub: t.refundSub ?? 0,
      refundUnsub: t.refundUnsub ?? 0,
      netPaidSub,
      netPaidUnsub,
      calcSub,
      calcUnsub,
      finalSub: cappedSub,
      finalUnsub: cappedUnsub,
      coaCapSub: t.coaCapSub,
      coaCapUnsub: t.coaCapUnsub,
      adjustmentSub: adjustmentSubByKey[t.key],
      adjustmentUnsub: adjustmentUnsubByKey[t.key],
      shareGradPlus: displayGradPlus.share[i],
      calcGradPlus,
      finalGradPlus: cappedGradPlus,
      paidGradPlus: t.paidGradPlus ?? 0,
      refundGradPlus: t.refundGradPlus ?? 0,
      netPaidGradPlus,
      coaCapGradPlus,
      adjustmentGradPlus: 0,
      // Per-term cap is informational (§4.8). Both values display as whole
      // Per-term cap "exceeds" flags are intentionally disabled.
      // The static per-term cap (reducedAnnual / activeTermCount) does not
      // account for locked/paid disbursements: when a prior term is paid,
      // the engine pushes unpaid balance forward into remaining terms via
      // balance-forward logic, which can legitimately exceed the static
      // per-term slice. Flagging that as a violation is misleading.
      // Revisit later with a paid-aware per-term cap calculation.
      exceedsPerTermCapSub: false,
      exceedsPerTermCapUnsub: false,
      exceedsPerTermCapGradPlus: false,
    };
  });

  const paidSubTotal = ordered.reduce((s, t) => s + (t.paidSub || 0), 0);
  const paidUnsubTotal = ordered.reduce((s, t) => s + (t.paidUnsub || 0), 0);
  const refundSubTotal = ordered.reduce((s, t) => s + (t.refundSub || 0), 0);
  const refundUnsubTotal = ordered.reduce((s, t) => s + (t.refundUnsub || 0), 0);
  const netPaidSubTotal = Math.max(0, paidSubTotal - refundSubTotal);
  const netPaidUnsubTotal = Math.max(0, paidUnsubTotal - refundUnsubTotal);
  const paidGradPlusTotal = ordered.reduce((s, t) => s + (t.paidGradPlus || 0), 0);
  const refundGradPlusTotal = ordered.reduce((s, t) => s + (t.refundGradPlus || 0), 0);
  const netPaidGradPlusTotal = Math.max(0, paidGradPlusTotal - refundGradPlusTotal);

  const totalFinalSub = termResults.reduce((s, t) => s + t.finalSub, 0);
  const totalFinalUnsub = termResults.reduce((s, t) => s + t.finalUnsub, 0);
  const totalFinalGradPlus = termResults.reduce((s, t) => s + t.finalGradPlus, 0);
  const remainingSub = Math.max(0, reducedSub - totalFinalSub - displaySub.unavailable);
  const remainingUnsub = Math.max(0, reducedUnsub - totalFinalUnsub - displayUnsub.unavailable);
  const remainingGradPlus = Math.max(0, reducedGradPlus - totalFinalGradPlus - displayGradPlus.unavailable);

  const eligibleTermsCount = finalSnap.eligible.filter(Boolean).length;
  const remainingTermsCount = ordered.filter(
    (t, i) => finalSnap.eligible[i] && !t.disbursed,
  ).length;

  // LTHT (Less-Than-Half-Time) warnings - emit from the engine so all
  // consumers (UI, API, PDF) share the same guidance without duplicating logic.
  const lthtTerms = termResults.filter((t) => t.enabled && t.status === "below_half_time");
  if (lthtTerms.length > 0) {
    const names = lthtTerms.map((t) => t.label).join(", ");
    warnings.push(
      `Less-than-half-time (LT-HT): ${names} - enrolled credits are below the half-time threshold. The student is ineligible for disbursement in ${lthtTerms.length === 1 ? "this term" : "these terms"}. LT-HT credits ${inp.countLthtInAyPct ? "are" : "are not"} counted in the AY enrollment percentage numerator.`,
    );
  }

  if (loanPeriodScope === "singleTerm") {
    if (!singleTermScopeValid) {
      warnings.push(
        "Review: select one enabled payment period for this loan. Keep the academic-year term setup unchanged.",
      );
    } else if (!singleTermEligible) {
      warnings.push("Single-term mode is below half-time. Final Direct Loan payout is $0.");
    } else {
      warnings.push("Single-term mode active. Equal and Proportional distribution do not apply.");
    }
  } else if (ordered.length === 1) {
    warnings.push(
      "Only one term is active. If this is a true one-term loan period, select Single-term loan period.",
    );
  }
  warnings.push("SOR eligibility amounts are gross Direct Loan amounts, not net of loan fees.");

  return {
    enrolledSumAll: enrolledSum,
    ftSumAll: ayFtUsed,
    ayFtUsed,
    enrollmentFractionRaw: finalSnap.ayPctRaw,
    sorPctRounded: pct,
    noReduction: pct >= 1,
    effectiveSubStatutory: caps.sub,
    effectiveUnsubStatutory: caps.unsub,
    effectiveCombinedLimit: caps.combined,
    subNeed,
    unsubNeed,
    subBaseline,
    unsubBaseline,
    subStatBaseline,
    unsubStatBaseline,
    subNeedAdjusted,
    unsubNeedAdjusted,
    doubleReductionApplied,
    additionalUnsubBase,
    additionalUnsubReduced,
    reducedSubRaw,
    reducedUnsubRaw,
    reducedSub,
    reducedUnsub,
    shiftedToUnsub,
    paidSubTotal,
    paidUnsubTotal,
    refundSubTotal,
    refundUnsubTotal,
    netPaidSubTotal,
    netPaidUnsubTotal,
    remainingSub,
    unavailableSub: displaySub.unavailable,
    unavailableUnsub: displayUnsub.unavailable,
    unavailableGradPlus: displayGradPlus.unavailable,
    remainingUnsub,
    eligibleTermsCount,
    remainingTermsCount,
    termResults,
    totalFinalSub,
    totalFinalUnsub,
    verifySub: reducedSub - totalFinalSub,
    verifyUnsub: reducedUnsub - totalFinalUnsub,
    warnings: Array.from(new Set(warnings)),
    recalcHistory,
    loanPeriodScope,
    singleTermScopeValid,
    singleTermPaymentPeriod: loanPeriodScope === "singleTerm" ? ordered[0]?.key : undefined,
    grossAmountBasis: true,
    awardYear,
    sorApplicable,
    currentSorReduction,
    effectiveDistributionModel,
    loanLimitException: inp.loanLimitException ?? false,
    coa,
    otherAid,
    requestedGradPlus,
    initialGradPlus,
    reducedGradPlus,
    gradPlusBasisConflict,
    paidGradPlusTotal,
    refundGradPlusTotal,
    netPaidGradPlusTotal,
    remainingGradPlus,
    totalFinalGradPlus,
    verifyGradPlus: reducedGradPlus - totalFinalGradPlus,
    perTermCapSub,
    perTermCapUnsub,
    perTermCapGradPlus,
    obbbTableIsPlaceholder: OBBB_TABLE_IS_PLACEHOLDER,
    calculationStages: [
      {
        id: "applicability",
        label: "Applicability",
        input: { awardYear, traditionalProrationApplies, loanPeriodScope,
          singleTermPaymentPeriod: loanPeriodScope === "singleTerm" ? ordered[0]?.key : undefined },
        output: { sorApplicable, singleTermScopeValid },
      },
      {
        id: "ordinary-pre-sor-maximum",
        label: "Ordinary pre-SOR maximum",
        input: { constraints: inp.constraints },
        output: { annualSubBaseline: subBaseline, annualUnsubBaseline: unsubBaseline,
          appliedSubBaseline: reductionSubBase, appliedUnsubBaseline: reductionUnsubBase,
          coa, otherAid },
      },
      {
        id: "sor-adjusted-maximum",
        label: "SOR-adjusted maximum",
        output: { sorPctRounded: pct, reducedSubRaw, reducedUnsubRaw, reducedSub, reducedUnsub },
      },
      {
        id: "grad-plus-gap",
        label: "Grad PLUS gap",
        output: { initialGradPlus, reducedGradPlus },
      },
      {
        id: "parent-distribution",
        label: "Parent distribution",
        output: {
          selectedDistributionModel: inp.distributionModel,
          effectiveDistributionModel,
          currentSorReduction,
          activeTerms: ordered.map((t) => t.key),
        },
      },
      {
        id: "net-display",
        label: "Net display",
        output: {
          feeSubUnsubPercent: inp.feeSubUnsubPercent,
          feeGradPlusPercent: inp.feeGradPlusPercent,
        },
      },
    ],
    modeledInputs: [
      "awardYear",
      "gradeLevel",
      "dependency",
      "enrollment",
      "need",
      "COA",
      "otherAid",
      "distributionModel",
      "paidHistory",
      "childTerms",
      "loanFees",
      ...(inp.constraints ? ["schoolValidatedCapsAndRequests"] : []),
    ],
    notModeledChecks: [
      "COD transaction validation",
      "Independent verification of NSLDS aggregate and lifetime limits",
      "R2T4 transaction processing",
      "Parent PLUS remaining eligibility and aggregate usage",
      "institutional SAP and final award approval",
      "institution-specific program classification",
    ],
  };
}

export const fmtCurrency = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
    signDisplay: n < 0 ? "always" : "auto",
  }).format(n);

/** v19 - cent-precision currency formatter for COD SmallCurrencyType cells. */
export const fmtCurrencyCents = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: n < 0 ? "always" : "auto",
  }).format(n);

export function calculateSORWithChildTerms(inp: SORInputs): SORResults {
  const results = calculateSOR(inp);
  const childAllocations = allocateChildTerms(results, inp.childTerms, {
    subUnsub: inp.feeSubUnsubPercent,
    gradPlus: inp.feeGradPlusPercent,
  });
  return { ...results, childAllocations };
}

export const fmtPct = (n: number) => `${Math.round(n * 100)}%`;

export const fmtPctPrecise = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 2 }).format(n);

export type { GradeLevel, Dependency } from "./loanLimits";
