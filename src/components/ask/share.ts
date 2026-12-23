import { toast } from "sonner";

export const ASK_LINK = "https://sor.myproduct.life/ask";
export const SHARE_SUBJECT = "Ask Ed about the Reduced Annual Loan Limit";
export const SHARE_TEXT =
  "Questions about the Reduced Annual Loan Limit, previously called Schedule of Reductions (SOR)? Ask Ed. It's free and independent of the U.S. Department of Education.";

export type Turn = { question: string; answer?: string | undefined };

/** The question, the full answer with its source link, and where it came from. */
export const turnText = (turns: Turn[]) =>
  turns
    .flatMap(({ question, answer }) =>
      answer ? [`Question: ${question}\n\nAnswer from Ask Ed:\n${answer}`] : [],
    )
    .join("\n\n---\n\n") + `\n\nAsk your own question: ${ASK_LINK}`;

export async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done, { position: "top-center" });
    return true;
  } catch {
    toast.error("Could not copy. Select the text and copy it instead.", { position: "top-center" });
    return false;
  }
}

const mail = (subject: string, body: string) =>
  `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
const teams = (text: string) =>
  `https://teams.microsoft.com/share?href=${encodeURIComponent(ASK_LINK)}&msgText=${encodeURIComponent(text)}`;

/** Email and Teams links stop working when they are too long, so a long text is copied for pasting instead. */
export async function shareText(where: "email" | "teams", text: string, subject = SHARE_SUBJECT) {
  const build = (body: string) => (where === "email" ? mail(subject, body) : teams(body));
  let url = build(text);
  if (url.length > 1900) {
    if (!(await copyText(text, "Copied. Paste it into your message."))) return;
    url = build(where === "email" ? `(Paste the copied answer here.)\n\n${ASK_LINK}` : "");
  }
  if (where === "email") window.location.href = url;
  else window.open(url, "_blank", "noopener,noreferrer");
}
