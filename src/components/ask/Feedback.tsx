import { useState, type FormEvent } from "react";

type Rating = "yes" | "partly" | "no";
const choices: [Rating, string][] = [
  ["yes", "Yes"],
  ["partly", "Partly"],
  ["no", "No"],
];

/** One tap to rate an answer, then an optional comment. */
export function Feedback({ answerRef }: { answerRef: string }) {
  const [rating, setRating] = useState<Rating>();
  const [comment, setComment] = useState("");
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  const [locked, setLocked] = useState(false);

  async function save(next: Rating, text?: string) {
    try {
      const response = await fetch("/api/ask-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: answerRef, rating: next, ...(text ? { comment: text } : {}) }),
      });
      return (await response.json()).status as string;
    } catch {
      return "unavailable";
    }
  }
  async function rate(next: Rating) {
    setRating(next);
    const saved = (await save(next)) === "saved";
    setLocked(saved);
    setNote(saved ? "" : "Your rating was not saved. Try again.");
  }
  async function send(event: FormEvent) {
    event.preventDefault();
    if (!rating || !comment.trim()) return;
    const status = await save(rating, comment.trim());
    if (status === "saved") setDone(true);
    setNote(
      status === "saved"
        ? ""
        : status === "privacy"
          ? "Remove names, school names, and identifying details, then send it again."
          : "Your comment was not sent. Try again.",
    );
  }

  return (
    <div className="ed-feedback">
      {locked ? (
        <p className="ed-rated">
          Did this answer your question?{" "}
          <strong>{choices.find(([value]) => value === rating)?.[1]}</strong>
          {!done && (
            <button type="button" onClick={() => setLocked(false)}>
              Change
            </button>
          )}
        </p>
      ) : (
        <fieldset>
          <legend>Did this answer your question?</legend>
          {choices.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={rating === value}
              onClick={() => rate(value)}
            >
              {label}
            </button>
          ))}
        </fieldset>
      )}
      {locked && !done && (
        <form onSubmit={send}>
          <label>
            <span>
              {rating === "yes"
                ? "Thanks. Anything to add? (optional)"
                : "What was missing or unclear? (optional)"}
            </span>
            <textarea
              value={comment}
              rows={2}
              maxLength={1000}
              onChange={(event) => setComment(event.target.value)}
            />
          </label>
          <button type="submit" disabled={!comment.trim()}>
            Send comment
          </button>
        </form>
      )}
      <p role="status">{note || (done ? "Thanks. That helps make Ed's answers better." : "")}</p>
    </div>
  );
}
