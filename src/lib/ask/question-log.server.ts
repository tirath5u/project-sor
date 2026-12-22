type Entry = {
  question: string;
  outcome: "answered" | "no_answer" | "private_info_blocked";
  followUp: boolean;
  usedCalculator: boolean;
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

/** Saves the question without visitor details. A failure never affects the answer. */
export async function saveQuestion({ question, outcome, followUp, usedCalculator }: Entry) {
  try {
    if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) return;
    const blocked = outcome === "private_info_blocked";
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rpc = supabaseAdmin.rpc.bind(supabaseAdmin) as unknown as
      (name: string, args: object) => { abortSignal: (signal: AbortSignal) => PromiseLike<unknown> };
    await rpc("save_ask_question", {
      p_question: blocked ? null : redact(question).slice(0, 2000),
      p_topic: blocked ? "Blocked" : topicOf(question),
      p_outcome: outcome, p_follow_up: followUp, p_used_calculator: usedCalculator,
    }).abortSignal(AbortSignal.timeout(1500));
  } catch {
    // Saving is optional.
  }
}
