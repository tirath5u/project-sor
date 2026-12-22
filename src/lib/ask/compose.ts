import { quickStudentEstimate } from "@/lib/quick-student-estimate";
import type { SORResults } from "@/lib/sor";
import type { Reading } from "./read-question";
import { FAQ_URL, topicText, type TopicId } from "./topics";

type Estimate = Pick<SORResults, "reducedSub" | "reducedUnsub" | "reducedGradPlus" | "unavailableSub" | "unavailableUnsub" | "unavailableGradPlus" | "gradPlusBasisConflict"> & {
  sorPercent: number; fullTimeYearCredits: number; enrolledYearCredits: number;
  grossTermPayouts: { term: string; subsidized: number; unsubsidized: number; gradPlus: number }[];
  termSplitOptions?: unknown[];
};
type Result = { askNext: string[]; invalidInput?: boolean; estimate?: Estimate; examples?: { fullTimeCreditsPerTerm: number; estimate: Estimate }[] | undefined };
type Estimated = Result & { estimate: Estimate };
export type Composed = { answer: string; tools: { name: string; result: unknown }[] };

const usd = (n: number) => "$" + n.toLocaleString("en-US");
const pct = (n: number) => `${Math.round(n * 100)}%`;
const list = (parts: string[]) => parts.length < 2 ? parts.join("") : parts.length === 2 ? parts.join(" and ") : `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}`;
const kinds = (sub: number, unsub: number, plus: number) =>
  list([...(sub ? [`${usd(sub)} Subsidized`] : []), ...(unsub ? [`${usd(unsub)} Unsubsidized`] : []), ...(plus ? [`${usd(plus)} Grad PLUS`] : [])]) || "$0";

function toInput(r: Reading) {
  const graduate = r.level === "graduate" || r.level === "professional";
  const one = r.singleTermLoan && r.terms?.length === 1;
  // A one-term loan uses only its own term, so the second term here is a placeholder.
  const terms = one ? [r.terms![0], r.terms![0]] : r.terms;
  return {
    level: graduate ? "graduate" as const : r.level as "undergraduate" | undefined,
    grade: r.level === "professional" ? "professional" as const : graduate ? undefined
      : r.year === "first" ? "firstYear" as const : r.year === "second" ? "secondYear" as const : r.year ? "thirdYearOrHigher" as const : undefined,
    dependency: graduate ? undefined : r.dependency,
    terms: terms?.map(({ credits, fullTime }) => ({ credits, fullTimeCredits: fullTime })),
    fullTimeCreditsPerTerm: r.fullTimePerTerm,
    graduateFullTimeUnknown: r.fullTimeUnknown,
    numberOfTerms: (one ? 2 : terms?.length ?? r.numberOfTerms) as 1 | 2 | 3 | 4 | undefined,
    summer: r.summer ? { credits: r.summer.credits, fullTimeCredits: r.summer.fullTime } : undefined,
    interimException: r.interimException,
    costOfAttendance: r.costOfAttendance,
    otherAid: r.otherAid,
    financialNeed: graduate ? undefined : r.financialNeed,
    requestedGradPlus: graduate ? r.gradPlusRequest : undefined,
    distribution: r.distribution,
    singleTermPaymentPeriod: one ? "term1" as const : undefined,
  };
}

function describe(e: Estimate, full: Estimate | undefined, r: Reading) {
  const one = r.singleTermLoan;
  const lines: string[] = [];
  const conflict = e.gradPlusBasisConflict;
  const period = one ? "for this one-term loan" : "for the year";
  lines.push(`Estimated limit ${period}: ${kinds(e.reducedSub, e.reducedUnsub, conflict ? 0 : e.reducedGradPlus)}.`);
  const reduced = e.sorPercent < 1;
  if (one) {
    const t = r.terms![0], ft = t.fullTime ?? r.fullTimePerTerm ?? (r.level === "undergraduate" ? 12 : undefined);
    lines.push(`A one-term loan is capped at half of the annual limit first. ${ft === undefined ? "" : `Then your ${t.credits} credits are compared with ${ft} full-time credits for that term, which is ${pct(e.sorPercent)}. `}${reduced ? "" : "There is no further reduction."}`.trim());
  } else if (reduced) {
    const exact = e.enrolledYearCredits / e.fullTimeYearCredits * 100;
    const rounds = Math.abs(exact - Math.round(exact)) > 1e-9 ? ", after rounding to a whole percent" : "";
    lines.push(`Why: you have ${e.enrolledYearCredits} credits for the year and full time is ${e.fullTimeYearCredits}. That is ${pct(e.sorPercent)}${rounds}.${full ? ` At full time, the same limit would be ${kinds(full.reducedSub, full.reducedUnsub, 0)}.` : ""}`);
  } else lines.push(`You are at full time for the year (${e.enrolledYearCredits} credits, full time is ${e.fullTimeYearCredits}), so there is no reduction.`);
  if (conflict) {
    const method = (name: string) => [conflict.primary, conflict.alternate].find((x) => x.basis.startsWith(name))!.amount;
    lines.push(`Grad PLUS: ED's documents give two methods. The ED FAQ method gives ${usd(method("FAQ"))}. The FSA Handbook method gives ${usd(method("Handbook"))}. Ask your school which one it uses.`);
  }
  if (!one) {
    lines.push("By term:\n" + e.grossTermPayouts.map((t) => {
      const total = t.subsidized + t.unsubsidized + (conflict ? 0 : t.gradPlus);
      return `- ${t.term}: ${total ? kinds(t.subsidized, t.unsubsidized, conflict ? 0 : t.gradPlus) : "$0, because this term is below half time"}`;
    }).join("\n"));
    const lost = kinds(e.unavailableSub, e.unavailableUnsub, e.unavailableGradPlus);
    if (lost !== "$0") lines.push(`The below-half-time term's share, ${lost}, is not paid and does not move to another term.`);
    if (e.termSplitOptions?.length) lines.push("Your school may place the odd dollar in either term.");
  }
  return lines;
}

function estimateText(result: Estimated, full: Estimate | undefined, r: Reading) {
  const graduate = r.level !== "undergraduate";
  const who = r.level === "undergraduate"
    ? `${r.dependency} undergraduate, ${r.year === "first" ? "first year" : r.year === "second" ? "second year" : "third year or higher"}` : `${r.level} student`;
  const fullTimes = r.terms!.map((t) => t.fullTime ?? r.fullTimePerTerm).filter((n) => n !== undefined);
  const lines = [`Based on: ${who}; ${list(r.terms!.map((t) => String(t.credits)))} credits${r.summer ? ` plus ${r.summer.credits} in summer` : ""}${fullTimes.length === r.terms!.length ? `; full time is ${new Set(fullTimes).size === 1 ? fullTimes[0] : list(fullTimes.map(String))} per term` : ""}. If that is wrong, tell me what to change.`];
  if (result.examples) {
    lines.push("The answer depends on how many credits your graduate program counts as full time. Here is the yearly limit for three common numbers:\n" +
      result.examples.map((x) => `- ${x.fullTimeCreditsPerTerm} credits: ${kinds(x.estimate.reducedSub, x.estimate.reducedUnsub, 0)} (${pct(x.estimate.sorPercent)})`).join("\n"));
  } else lines.push(...describe(result.estimate, full, r));
  if (graduate && r.interimException !== true && r.gradPlusRequest) lines.push("Grad PLUS is not included. It is only available if your school confirms you have the interim exception.");

  const assumed = [
    ...(!graduate && r.fullTimePerTerm === undefined && r.terms?.some((t) => t.fullTime === undefined) ? ["12 credits is full time in each term"] : []),
    ...(!r.summer && !r.singleTermLoan ? ["no summer term"] : []),
    ...(!r.singleTermLoan ? ["the loan covers the whole year"] : []),
    ...(r.level === "professional" ? ["your school classifies your program as professional"] : []),
    ...(graduate && r.interimException === undefined ? ["you do not have the interim exception"] : []),
    ...(r.interimException === true ? ["your school confirmed your interim exception"] : []),
    ...(!graduate && r.financialNeed === undefined ? ["you have enough financial need for Subsidized"] : []),
    ...(r.costOfAttendance === undefined ? ["your cost of attendance and other aid do not lower the limit"] : r.otherAid === undefined ? ["no other aid"] : []),
    ...(!r.distribution && !r.singleTermLoan && !result.examples ? ["payments follow your credits in each term, though your school may split them equally"] : []),
    "nothing has been paid yet",
  ];
  lines.push(`This assumes ${list(assumed).replaceAll(", though your school may split them equally,", " (your school may split them equally),")}.`);
  if (graduate && r.interimException === undefined) lines.push("Next question: were you enrolled in this program on June 30, 2026, with a Direct Loan for it before July 1, 2026?");
  lines.push("Your aid office sets the final amount.");
  return lines;
}

const calendars: Partial<Record<NonNullable<Reading["calendar"]>, TopicId>> = {
  clockHour: "clockHour", nonterm: "nonterm", unequalTerms: "unequalTerms",
  equalNineWeekTerms: "equalNineWeekTerms", subscription: "subscription", unclear: "calendarUnclear",
};
const calendarTopics = new Set<TopicId>(Object.values(calendars));
// These cases need a school calculation, so no estimate is shown with them.
const noEstimate = new Set<TopicId>([...calendarTopics, "thanks", "remainingPeriod", "transferOrProgramChange", "withdrawal", "outOfScope", "sharedPrivacy"]);

export function composeAnswer(reading: Reading): Composed {
  const calendar = reading.calendar && calendars[reading.calendar];
  const picked: TopicId[] = calendar ? [calendar] : reading.topics;
  if (picked.some((id) => noEstimate.has(id))) {
    const useful = picked.filter((id) => id !== "outOfScope" && id !== "start");
    return { answer: (useful.length ? useful : picked).map(topicText).join("\n\n"), tools: [] };
  }
  // The estimate already shows the limit that applies, so the general list would only distract.
  const explain = picked.filter((id) => id !== "start" && !(id === "limitAmounts" && reading.terms)).map(topicText);
  // Facts alone, without a question about a rule, are a request for an estimate.
  if (!reading.wantsEstimate && !(reading.terms && !picked.length)) {
    return { answer: explain.join("\n\n") || topicText("start"), tools: [] };
  }
  if (explain.length && !reading.terms && !reading.level) {
    return { answer: [...explain, "For an estimate, tell me your level, your credits for each term, and how many credits your school counts as full time."].join("\n\n"), tools: [] };
  }
  const input = toInput(reading);
  const result: Result = quickStudentEstimate(input);
  const tools: Composed["tools"] = [{ name: "quick_student_estimate", result }];
  if (!result.estimate) {
    if (result.invalidInput) return { answer: [...explain, topicText("start")].join("\n\n"), tools };
    const known = reading.level || reading.terms;
    const ask = result.askNext[0];
    return { answer: [...explain, known || explain.length ? `To estimate your amount, I need one more thing. ${ask}` : topicText("start")].join("\n\n"), tools };
  }
  let full: Estimate | undefined;
  if (result.estimate.sorPercent < 1 && !reading.singleTermLoan) {
    const ft = (t: { fullTimeCredits?: number | undefined }) => t.fullTimeCredits ?? input.fullTimeCreditsPerTerm ?? 12;
    const comparison: Result = quickStudentEstimate({
      ...input, requestedGradPlus: undefined,
      terms: input.terms!.map((t) => ({ ...t, credits: ft(t) })),
      summer: input.summer ? { ...input.summer, credits: ft(input.summer) } : undefined,
    });
    if (comparison.estimate) {
      full = comparison.estimate;
      tools.push({ name: "full_time_comparison", result: comparison });
    }
  }
  const lines = [...explain, ...estimateText(result as Estimated, full, reading)];
  if (!lines.some((line) => line.includes(FAQ_URL))) lines.push(`Rule: ED FAQ on reducing annual loan limits, July 2026.\n${FAQ_URL}`);
  return { answer: lines.join("\n\n"), tools };
}
