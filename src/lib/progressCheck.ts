/** The two satisfactory academic progress checks a student can do with transcript numbers. 34 CFR 668.34(a)(4) and (5). */
export interface ProgressInput {
  tried: number;
  passed: number;
  neededPace: number;
  gpa: number | null;
  neededGpa: number;
}
export interface ProgressResult {
  /** Percent, rounded down to one decimal so it never looks better than it is. */
  pace: number;
  /** "close" means the school's rounding decides, for example 66.6% against 67%. */
  paceStatus: "meets" | "close" | "below";
  gpaStatus: "meets" | "below" | null;
  /** Credits to pass in a row, with no more failed or withdrawn, to reach the pace. 0 when already there. */
  creditsToCatchUp: number;
}

export function checkProgress(x: ProgressInput): ProgressResult | null {
  const { tried, passed, neededPace, gpa, neededGpa } = x;
  if (![tried, passed, neededPace].every(Number.isFinite)) return null;
  if (
    tried <= 0 ||
    tried > 400 ||
    passed < 0 ||
    passed > tried ||
    neededPace < 1 ||
    neededPace > 99
  )
    return null;
  if (gpa !== null && !(gpa >= 0 && gpa <= 5 && neededGpa >= 0 && neededGpa <= 5)) return null;
  const short = neededPace * tried - 100 * passed;
  const exact = (100 * passed) / tried;
  return {
    pace: Math.floor((1000 * passed) / tried) / 10,
    paceStatus: short <= 0 ? "meets" : neededPace - exact <= 0.5 ? "close" : "below",
    gpaStatus: gpa === null ? null : gpa >= neededGpa ? "meets" : "below",
    creditsToCatchUp: short <= 0 ? 0 : Math.ceil(short / (100 - neededPace)),
  };
}
