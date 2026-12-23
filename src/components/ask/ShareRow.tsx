import { ASK_LINK, SHARE_TEXT, copyText, shareText, turnText, type Turn } from "./share";

/** Copy, email, and Teams. With turns it shares the questions and answers; without, it shares the page. */
export function ShareRow({
  label,
  turns,
  className = "",
}: {
  label: string;
  turns?: Turn[];
  className?: string;
}) {
  const text = turns ? turnText(turns) : SHARE_TEXT;
  const copyLabel = !turns
    ? "Copy link"
    : turns.length > 1
      ? "Copy all"
      : "Copy question and answer";
  return (
    <div className={`ed-sharing ${className}`} role="group" aria-label={label}>
      <span aria-hidden="true">{label}</span>
      <button
        type="button"
        onClick={() => copyText(turns ? text : ASK_LINK, turns ? "Copied" : "Link copied")}
      >
        {copyLabel}
      </button>
      <button
        type="button"
        onClick={() => shareText("email", turns ? text : `${text}\n\n${ASK_LINK}`)}
      >
        Email
      </button>
      <button type="button" onClick={() => shareText("teams", text)}>
        Teams
      </button>
    </div>
  );
}
