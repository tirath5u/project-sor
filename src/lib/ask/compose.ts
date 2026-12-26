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

/** Turn a yearly full-time number into a per-term one, and find the most Grad PLUS a qualifying student could ask for. */
function prepare(r: Reading): Reading {
  const count = r.singleTermLoan ? r.numberOfTerms && r.numberOfTerms > 1 ? r.numberOfTerms : 2 : (r.terms?.length ?? r.numberOfTerms ?? 2) + (r.summer ? 1 : 0);
  // No school counts 24 or more credits as full time in one term, so that number is for the year.
  const year = r.fullTimePerYear ?? (r.fullTimePerTerm !== undefined && r.fullTimePerTerm >= 24 ? r.fullTimePerTerm : undefined);
  const perTerm = r.fullTimePerTerm !== undefined && r.fullTimePerTerm < 24 ? r.fullTimePerTerm : year === undefined ? undefined : year / count;
  const plus = r.level !== "undergraduate" && r.interimException && r.costOfAttendance !== undefined && r.gradPlusRequest === undefined
    ? Math.max(0, r.costOfAttendance - (r.otherAid ?? 0)) : r.gradPlusRequest;
  return { ...r, fullTimePerTerm: perTerm, gradPlusRequest: plus, financialNeed: r.notSubsidized ? 0 : r.financialNeed };
}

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

/** The limit after a stated lifetime balance, when that balance is the smaller number. ED FAQ question 9: limits first, then the percentage. */
function balanceLimit(full: Estimate | undefined, e: Estimate, r: Reading) {
  if (r.lifetimeLeft === undefined || r.singleTermLoan) return undefined;
  const start = full ?? e;
  const before = start.reducedSub + start.reducedUnsub;
  return r.lifetimeLeft < before ? { before, limit: Math.round(r.lifetimeLeft * Math.round(e.sorPercent * 100) / 100) } : undefined;
}

/** What they already owe can leave less than the yearly limit. Loans can include interest, PLUS, or undergraduate loans, so Ed warns and does not subtract. */
function owedLine(full: Estimate | undefined, e: Estimate, r: Reading) {
  if (r.owedBefore === undefined || r.lifetimeLeft !== undefined) return [];
  const tell = "Ask your aid office how much you have left under it. If you tell me that number, I can redo this estimate.";
  if (r.interimException) return [`Check this too: you said you already have ${usd(r.owedBefore)} in loans. A total borrowing limit applies as well, and it can leave you less than the amount below. ${tell}`];
  const start = full ?? e;
  const total = r.level === "graduate" ? 100_000 : r.level === "professional" ? 200_000 : r.dependency === "dependent" ? 31_000 : 57_500;
  if (total - r.owedBefore >= start.reducedSub + start.reducedUnsub) return [];
  const kind = r.level === "undergraduate" ? `${r.dependency} undergraduates` : `${r.level} students`;
  return [`Check this first: you said you already have ${usd(r.owedBefore)} in loans. The total limit for ${kind} is ${usd(total)}${r.level === "undergraduate" ? "" : ", not counting undergraduate loans"}, so you may be able to borrow less than the amount below, or nothing. ${tell}`];
}

/** For each term, in payment order, whether its credits are under half of full time. */
const belowHalf = (r: Reading, fullTime = r.fullTimePerTerm ?? 12) =>
  [...r.terms!, ...(r.summer ? [r.summer] : [])].map((t) => t.credits * 2 < (t.fullTime ?? fullTime));

/** A payment was made, but the student did not say how much, so amounts by term would be wrong. */
const paidUnknown = (r: Reading) => !!r.loanWasPaid && r.alreadyPaid === undefined;

function describe(e: Estimate, full: Estimate | undefined, r: Reading) {
  const one = r.singleTermLoan;
  const lines: string[] = [];
  const below = belowHalf(r), nothing = below.every(Boolean);
  if (nothing) lines.push(`Your loan payment would be $0, because ${below.length === 1 ? "this term is" : below.length === 2 ? "both terms are" : "every term is"} below half time.`);
  else if (r.costOfAttendance !== undefined && r.costOfAttendance <= (r.otherAid ?? 0)) lines.push("Your other aid already covers your cost of attendance, so there is no room for a loan.");
  const balance = balanceLimit(full, e, r);
  if (balance) {
    lines.push(`Estimated limit for the year: ${usd(balance.limit)} in total.`,
      `Why: you have ${usd(r.lifetimeLeft!)} left under your lifetime total, which is less than the ${usd(balance.before)} you could otherwise borrow this year at full time. The school starts with the smaller number, then applies your percentage: ${e.enrolledYearCredits} credits out of ${e.fullTimeYearCredits} for the year is ${pct(e.sorPercent)}.`);
    if (e.grossTermPayouts.some((t) => t.subsidized + t.unsubsidized === 0)) lines.push("A term below half time pays $0, and its share does not move to another term.");
    return [...lines, ...(nothing ? [] : paidLines(balance.limit, r))];
  }
  const conflict = e.gradPlusBasisConflict;
  const period = one ? "for this one-term loan" : "for the year";
  lines.push(`Estimated limit ${period}: ${kinds(e.reducedSub, e.reducedUnsub, conflict ? 0 : e.reducedGradPlus)}.`);
  const reduced = e.sorPercent < 1;
  if (one) {
    const t = r.terms![0], ft = t.fullTime ?? r.fullTimePerTerm ?? (r.level === "undergraduate" ? 12 : undefined);
    lines.push(`A one-term loan is capped at half of the annual limit first. ${ft === undefined ? "" : `Then your ${t.credits} ${t.credits === 1 ? "credit is" : "credits are"} compared with ${ft} full-time ${ft === 1 ? "credit" : "credits"} for that term, which is ${pct(e.sorPercent)}. `}${reduced ? "" : "There is no further reduction."}`.trim());
  } else if (reduced) {
    const exact = e.enrolledYearCredits / e.fullTimeYearCredits * 100;
    const rounds = Math.abs(exact - Math.round(exact)) > 1e-9 ? ", after rounding to a whole percent" : "";
    lines.push(`Why: you have ${e.enrolledYearCredits} credits for the year and full time is ${e.fullTimeYearCredits}. That is ${pct(e.sorPercent)}${rounds}.${full ? ` At full time, the same limit would be ${kinds(full.reducedSub, full.reducedUnsub, 0)}.` : ""}`);
  } else lines.push(`You are at full time for the year (${e.enrolledYearCredits} credits, full time is ${e.fullTimeYearCredits}), so there is no reduction.`);
  if (conflict) {
    const method = (name: string) => [conflict.primary, conflict.alternate].find((x) => x.basis.startsWith(name))!.amount;
    lines.push(`Grad PLUS: ED's documents give two methods. The ED FAQ method (questions 19 and 20) gives ${usd(method("FAQ"))}. The FSA Handbook method (Volume 8, Chapter 4) gives ${usd(method("Handbook"))}. Ask your school which one it uses.`);
  }
  if (nothing && r.alreadyPaid && !one) lines.push(`You said ${usd(r.alreadyPaid)} was already paid. A payment that was correct when it was made does not have to be recalculated, though your school may choose to adjust it.`);
  if (!one && r.alreadyPaid && !e.reducedGradPlus && !nothing) lines.push(...paidLines(e.reducedSub + e.reducedUnsub, r));
  else if (!one && paidUnknown(r) && !e.reducedGradPlus && !nothing) lines.push("You said a loan was already paid. Your school subtracts that payment from the year's limit above. What is left is the most you can still get this year, and it can be $0. A term below half time still pays $0. Tell me how much was paid, and I can work out what is left.");
  else if (!one) {
    lines.push("By term:\n" + e.grossTermPayouts.map((t, i) => {
      const total = t.subsidized + t.unsubsidized + (conflict ? 0 : t.gradPlus);
      // With three or more terms, the second is often winter, so number them instead of saying Fall and Spring.
      const name = r.terms!.length > 2 && i < r.terms!.length ? `Term ${i + 1}` : t.term.replace("Summer 1", "Summer");
      return `- ${name}: ${total ? kinds(t.subsidized, t.unsubsidized, conflict ? 0 : t.gradPlus) : below[i] ? "$0, because this term is below half time" : "$0"}`;
    }).join("\n"));
    const lost = kinds(e.unavailableSub, e.unavailableUnsub, e.unavailableGradPlus);
    if (lost !== "$0") lines.push(nothing ? "The yearly limit is not paid out, and it does not move to another term." : `The below-half-time term's share, ${lost}, is not paid and does not move to another term.`);
    if (e.termSplitOptions?.length) lines.push("Your school may place the odd dollar in either term.");
  }
  return lines;
}

/** ED FAQ question 17: what is left is the recalculated limit minus what was already paid. */
function paidLines(limit: number, r: Reading) {
  if (!r.alreadyPaid) return [];
  const left = Math.max(0, limit - r.alreadyPaid);
  // With two terms, the money already paid was for the first one. If the last one is below half time, nothing more is paid.
  const halves = r.terms?.length === 2 && !r.summer ? r.terms.map((t) => {
    const full = t.fullTime ?? r.fullTimePerTerm ?? (r.level === "undergraduate" && !r.fullTimePerYear ? 12 : undefined);
    return full === undefined ? undefined : t.credits * 2 < full;
  }) : [];
  if (left && halves[0] === false && halves[1] === true)
    return [`You said ${usd(r.alreadyPaid)} was already paid. Your next payment would be $0, because ${r.terms![1]!.credits} credits is below half time for that term. The other ${usd(left)} of the year's limit is not paid unless you add credits.`];
  return [`You said ${usd(r.alreadyPaid)} was already paid. ${left
    ? `That leaves up to ${usd(left)} for the rest of the year. A term below half time still pays $0.`
    : "That uses the whole limit, so $0 is left for the rest of the year."}`,
  ...(limit < r.alreadyPaid ? ["A payment that was correct when it was made does not have to be recalculated, though your school may choose to adjust it."] : [])];
}

const halfTimeNote = (below: boolean[]) => below.every(Boolean) ? ", but it pays $0 because you would be below half time"
  : below.some(Boolean) ? ", but a term below half time pays $0" : "";

function estimateText(result: Estimated, full: Estimate | undefined, r: Reading) {
  const graduate = r.level !== "undergraduate";
  const who = r.level === "undergraduate"
    ? `${r.dependency} undergraduate, ${r.year === "first" ? "first year" : r.year === "second" ? "second year" : "third year or higher"}` : `${r.level} student`;
  const fullTimes = r.terms!.map((t) => t.fullTime ?? r.fullTimePerTerm).filter((n) => n !== undefined);
  const lines = [`Based on: ${who}; ${list(r.terms!.map((t) => String(t.credits)))} ${r.terms!.length === 1 && r.terms![0].credits === 1 ? "credit" : "credits"}${r.summer ? ` plus ${r.summer.credits} in summer` : ""}${fullTimes.length === r.terms!.length ? `; full time is ${new Set(fullTimes).size === 1 ? fullTimes[0] : list(fullTimes.map(String))} per term` : ""}${r.notSubsidized && !graduate ? "; not eligible for Subsidized" : ""}. If that is wrong, tell me what to change.`];
  if (result.examples) {
    lines.push("The answer depends on how many credits your graduate program counts as full time. Here is the yearly limit for three common numbers:\n" +
      result.examples.map((x) => `- ${x.fullTimeCreditsPerTerm} credits: ${kinds(x.estimate.reducedSub, x.estimate.reducedUnsub, 0)} (${pct(x.estimate.sorPercent)})${halfTimeNote(belowHalf(r, x.fullTimeCreditsPerTerm))}`).join("\n"));
  } else lines.push(...owedLine(full, result.estimate, r), ...describe(result.estimate, full, r));
  if (graduate && r.interimException !== true && r.gradPlusRequest) lines.push("Grad PLUS is not included. It is only available if your school confirms you have the interim exception.");

  if (graduate && r.interimException === true && r.gradPlusRequest === undefined) lines.push("This does not include Grad PLUS, which is reduced for your enrollment too. To estimate it, tell me your cost of attendance and your other aid for the year.");

  const byTerm = !r.singleTermLoan && !result.examples && !(result.estimate && balanceLimit(full, result.estimate, r)) && !((r.alreadyPaid || paidUnknown(r)) && !result.estimate?.reducedGradPlus);
  const paidUsed = !!r.alreadyPaid && !r.singleTermLoan && !result.examples && !result.estimate?.reducedGradPlus;
  if (r.alreadyPaid && !paidUsed) lines.push(`This does not subtract the ${usd(r.alreadyPaid)} already paid. Ask your school how much is left.`);
  if (paidUnknown(r) && result.estimate?.reducedGradPlus) lines.push("This does not subtract the payment you already received. Ask your school how much is left.");
  const assumed = [
    ...(!graduate && r.fullTimePerTerm === undefined && r.terms?.some((t) => t.fullTime === undefined) ? ["12 credits is full time in each term"] : []),
    ...(!r.summer && !r.singleTermLoan ? ["no summer term"] : []),
    ...(!r.singleTermLoan ? ["the loan covers the whole year"] : []),
    ...(r.level === "professional" ? ["your school classifies your program as professional"] : []),
    ...(graduate && r.interimException === undefined ? ["you do not have the interim exception"] : []),
    ...(r.interimException === true ? ["your school confirmed your interim exception"] : []),
    ...(!graduate && r.financialNeed === undefined ? ["you have enough financial need for Subsidized"] : []),
    ...(r.costOfAttendance === undefined ? ["your cost of attendance and other aid do not lower the limit"] : r.otherAid === undefined ? ["no other aid"] : []),
    ...(!r.distribution && byTerm ? ["payments follow your credits in each term, though your school may split them equally"] : []),
    ...(r.topics.includes("transferOrProgramChange") ? ["you have had no federal loans from another school for this school year"] : []),
    ...(r.alreadyPaid || paidUnknown(r) ? [] : ["nothing has been paid yet"]),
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
const noEstimate = new Set<TopicId>([...calendarTopics, "thanks", "remainingPeriod", "transferOrProgramChange", "withdrawal", "stoppedGoing", "pell", "outOfScope", "sharedPrivacy"]);

export function composeAnswer(read: Reading): Composed {
  const reading = prepare(read);
  const calendar = reading.calendar && calendars[reading.calendar];
  // The transfer answer already says what ends the exception, so the full exception text would bury it.
  const picked: TopicId[] = calendar ? [calendar] : reading.topics.filter((id) => id !== "interimException" || !reading.topics.includes("transferOrProgramChange"));
  // ED's transfer guidance conflicts only about earlier loans, so a one-term loan can be estimated without them.
  const transferTerm = picked.includes("transferOrProgramChange") && !!reading.singleTermLoan && !!reading.terms;
  if (picked.some((id) => noEstimate.has(id) && !(transferTerm && id === "transferOrProgramChange"))) {
    const useful = picked.filter((id) => id !== "outOfScope" && id !== "start");
    return { answer: (useful.length ? useful : picked).map(topicText).join("\n\n"), tools: [] };
  }
  // The estimate already shows the limit that applies, so the general list would only distract.
  const explain = picked.filter((id) => id !== "start" && !(transferTerm && id === "transferOrProgramChange") && !(id === "limitAmounts" && reading.terms)
    // A dollar amount for Grad PLUS answers these better than the general text.
    && !((id === "gradPlus" || id === "interimException") && reading.terms && reading.interimException && reading.gradPlusRequest)).map(topicText);
  // Facts alone are a request for an estimate. So is asking why their own loan is smaller.
  if (!reading.wantsEstimate && !(reading.terms && (!picked.length || (picked.includes("whyReduced") && reading.level)
    // "Is a certificate student included? 6 credits both terms, first year independent" gave everything an estimate needs.
    || (picked.includes("whoIsCovered") && reading.level && (reading.level === "undergraduate" ? reading.year && reading.dependency : reading.fullTimePerTerm))))) {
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
  const short = result.estimate.fullTimeYearCredits - result.estimate.enrolledYearCredits;
  if (picked.includes("fullAmount") && !result.examples && !reading.singleTermLoan && short > 0) {
    lines.unshift(`You need ${short} more ${short === 1 ? "credit" : "credits"} this year to reach the full amount. You have ${result.estimate.enrolledYearCredits}, and full time for the year is ${result.estimate.fullTimeYearCredits}.`);
  }
  if (transferTerm) lines.splice(-1, 0, "If you already had federal loans for this school year at another school, they can lower this amount. ED's guidance on that has changed, so ask the new school how it counts them.");
  if (!lines.some((line) => line.includes(FAQ_URL))) lines.push(`Rule: ED FAQ on reducing annual loan limits, July 2026.\n${FAQ_URL}`);
  return { answer: lines.join("\n\n"), tools };
}
