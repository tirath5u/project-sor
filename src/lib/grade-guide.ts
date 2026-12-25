/** Plain meanings for the gradeLevel codes. Amounts come from the calculator's own limit tables. */
import {
  GRADE_LEVELS_BY_AWARD_YEAR,
  isGradOrProf,
  lookupLimits,
  type Dependency,
  type GradeLevel,
} from "@/lib/loanLimits";

const MEANING: Record<GradeLevel, string> = {
  g0: "First-year undergraduate, never attended college before",
  g1: "First-year undergraduate, attended college before",
  g2: "Second-year undergraduate",
  g3: "Third-year undergraduate",
  g4: "Fourth-year undergraduate",
  g5: "Fifth-year or other undergraduate",
  g6: "First-year graduate or professional",
  g7: "Continuing graduate or professional",
  g8: "Graduate, never a professional student",
  g9: "Graduate, was a professional student",
  g10: "Professional, never a graduate student",
  g11: "Professional, was a graduate student",
  g12: "Graduate and professional at once, more than half graduate",
  g13: "Graduate and professional at once, half or more professional",
};

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

function limitText(code: GradeLevel, exception: boolean): string {
  const total = (dependency: Dependency) => {
    const { sub, unsub } = lookupLimits(code, dependency, false, exception);
    return money(sub + unsub);
  };
  return isGradOrProf(code)
    ? total("independent")
    : `${total("dependent")} dependent, ${total("independent")} independent`;
}

export const GRADE_LEVEL_GUIDE = (Object.keys(MEANING) as GradeLevel[]).map((code) => {
  const years = (["2025-26", "2026-27"] as const).filter((y) => GRADE_LEVELS_BY_AWARD_YEAR[y].includes(code));
  return {
    code,
    meaning: MEANING[code],
    years: years.length === 2 ? "Both" : `${years[0]} only`,
    limit: limitText(code, false),
    exceptionLimit: limitText(code, true),
  };
});

export const GRADE_LEVEL_DESCRIPTION = `Student level. Sets the yearly limit before any reduction. ${GRADE_LEVEL_GUIDE.map(
  (r) => `${r.code}: ${r.meaning}${r.years === "Both" ? "" : ` (${r.years})`}, ${r.limit}${r.exceptionLimit === r.limit ? "" : ` (${r.exceptionLimit} with loanLimitException)`}.`,
).join(" ")} Send programLevel graduate with g6 through g13.`;

export const OVERRIDE_LIMITS_DESCRIPTION =
  "False: limits come from gradeLevel, dependency, and loanLimitException, and subStatutory and unsubStatutory are ignored. True: the typed limits are used instead. Use true only for limits the school confirmed.";

export const TYPED_LIMIT_DESCRIPTION =
  "Used only when overrideLimits is true. Otherwise the gradeLevel limit applies, and the response includes a TYPED_LIMIT_NOT_USED warning if a nonzero amount sent here is different.";
