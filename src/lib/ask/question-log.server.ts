import type { Visitor } from "./visitor";

type Entry = {
  question: string;
  outcome: "answered" | "no_answer" | "private_info_blocked";
  followUp: boolean;
  usedCalculator: boolean;
  ref: string;
  answer?: string | undefined;
  visitor: Visitor;
};

const topics: [string, RegExp][] = [
  ["Grad PLUS", /\bgrad(uate)?\s*plus\b/i],
  ["Parent PLUS", /\bparent\s*plus\b/i],
  ["Loan limit exception", /\b(exception|grandfather\w*|legacy|old limits?)\b/i],
  ["Nonterm or other calendar", /\b(clock[ -]hours?|non-?term|non-?standard|subscription|bbay|modules?)\b/i],
  ["Summer or winter", /\b(summer|winter|intersession)\b/i],
  ["Below half time", /\b(below|less than|under) half[ -]time\b/i],
  ["Dropped or changed credits", /\b(drop\w*|withdr[ae]w\w*|add(ed|ing)? (a )?class\w*|chang\w+ (my )?credits)\b/i],
  ["Repayment", /\b(repay\w*|forgiv\w*|interest)\b/i],
  ["Loan estimate", /\b(credits?|how much|borrow|estimate)\b/i],
];
export const topicOf = (question: string) => topics.find(([, match]) => match.test(question))?.[0] ?? "Other";

/** Second pass after the page's own privacy block: links, emails, phone numbers, and long numbers. */
export const redact = (question: string) => question
  .replace(/\bhttps?:\/\/\S+|\bwww\.\S+/gi, "[removed]")
  .replace(/\S+@\S+/g, "[removed]")
  .replace(/\+?\(?\d{3}\)?[ .-]?\d{3}[ .-]\d{4}\b/g, "[removed]")
  .replace(/\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/g, "[removed]")
  .replace(/\b\d{7,}\b/g, "[removed]");

/** The estimate line, or the opening of a rule answer. Enough to see what the person was told. */
export const resultOf = (answer?: string) => answer
  ? (/^Estimated limit.*$/m.exec(answer)?.[0] ?? answer.split("\n")[0]!).slice(0, 300) : null;

/** Saves the question without a name, address, or visitor ID. A failure never affects the answer. */
export async function saveQuestion({ question, outcome, followUp, usedCalculator, ref, answer, visitor }: Entry) {
  try {
    if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) return;
    const blocked = outcome === "private_info_blocked";
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rpc = supabaseAdmin.rpc.bind(supabaseAdmin) as unknown as
      (name: string, args: object) => { abortSignal: (signal: AbortSignal) => PromiseLike<{ error?: { code?: string } | null } | undefined> };
    const basic = {
      p_question: blocked ? null : redact(question).slice(0, 2000),
      p_topic: blocked ? "Blocked" : topicOf(question),
      p_outcome: outcome, p_follow_up: followUp, p_used_calculator: usedCalculator,
    };
    const saved = await rpc("save_ask_question_v2", {
      ...basic, p_ref: ref, p_result: resultOf(answer), p_device: visitor.device, p_system: visitor.system,
      p_browser: visitor.browser, p_country: visitor.country, p_came_from: visitor.cameFrom,
    }).abortSignal(AbortSignal.timeout(1500));
    // Until the database update has run, keep saving questions the earlier way.
    if (saved?.error?.code === "PGRST202") await rpc("save_ask_question", basic).abortSignal(AbortSignal.timeout(1500));
  } catch {
    // Saving is optional.
  }
}
