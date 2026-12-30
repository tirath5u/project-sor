import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Answer } from "@/components/ask/Answer";
import { AskStory } from "@/components/ask/AskStory";
import { Feedback } from "@/components/ask/Feedback";
import { EdSlot } from "@/components/ask/EdSlot";
import { ShareRow } from "@/components/ask/ShareRow";
import { NextLinks } from "@/components/ask/NextLinks";
import type { Next } from "@/lib/ask/next-links";
import { useEd } from "@/components/ask/useEd";
import { countAsk } from "@/lib/analytics/siteAnalytics";
import styles from "@/components/ask/ask-ed.css?url";

const status = createServerFn({ method: "GET" }).handler(async () =>
  (await import("@/lib/ask/ask.server")).askEnabled(),
);
const plugin = "https://chatgpt.com/plugins/plugin_asdk_app_6ac5658b32908191b846907bb1ef577d";
type Message = { role: "user" | "assistant"; content: string; signature?: string };
// The name of the site that linked here, or the "utm_source" in a shared link.
function cameFrom() {
  const source = new URLSearchParams(window.location.search).get("utm_source");
  if (source && /^[a-z0-9.-]{1,80}$/i.test(source)) return source;
  try {
    const host = new URL(document.referrer).hostname;
    return host && host !== window.location.hostname ? host.slice(0, 80) : undefined;
  } catch {
    return undefined;
  }
}

const title = "Ask Ed: Student Loan Limit Questions, Answered Free";
const description =
  "Ask how taking fewer credits, half time, or a dropped class changes your federal student loan limit. Free, plain answers. Not official guidance.";
const thinking = [
  "Finding the right page.",
  "Counting credits. My favorite part, sadly.",
  "Checking the footnotes. There are always footnotes.",
  "Straightening my tie. Almost there.",
];

export const Route = createFileRoute("/ask")({
  loader: () => status(),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: "https://sor.myproduct.life/ask" },
      { property: "og:image", content: "https://sor.myproduct.life/ed/ask-ed-share.png" },
      { property: "og:image:alt", content: "Ask Ed, a hedgehog in a navy suit holding rulebooks" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: "https://sor.myproduct.life/ed/ask-ed-share.png" },
    ],
    links: [
      { rel: "canonical", href: "https://sor.myproduct.life/ask" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;600;700&family=Caprasimo&display=swap",
      },
      { rel: "stylesheet", href: styles },
    ],
  }),
  component: AskPage,
});

function AskPage() {
  const enabled = Route.useLoaderData();
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);
  const [fallback, setFallback] = useState("");
  const [privacy, setPrivacy] = useState("");
  const [refs, setRefs] = useState<Record<number, string>>({});
  const [nexts, setNexts] = useState<Record<number, Next>>({});
  const [started, setStarted] = useState(false);
  const [typing, setTyping] = useState(false);
  const [justAnswered, setJustAnswered] = useState(false);
  const [line, setLine] = useState(0);
  const page = useRef<HTMLElement>(null);
  const thread = useRef<HTMLOListElement>(null);
  useEd(
    page,
    started,
    pending ? "thinking" : justAnswered ? "answering" : typing ? "listening" : "idle",
  );

  // Keep the newest question at the top, so a long answer is read from its start.
  useEffect(() => {
    if (!messages.length) return;
    thread.current?.lastElementChild?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, [messages]);
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(() => setLine((n) => (n + 1) % thinking.length), 2600);
    return () => clearInterval(timer);
  }, [pending]);
  useEffect(() => {
    if (!justAnswered) return;
    const timer = setTimeout(() => setJustAnswered(false), 6000);
    return () => clearTimeout(timer);
  }, [justAnswered]);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!question.trim() || pending || fallback) return;
    const submitted = question.trim();
    const next: Message[] = [...messages, { role: "user", content: submitted }];
    setMessages(next);
    setQuestion("");
    setPrivacy("");
    setStarted(true);
    setJustAnswered(false);
    setLine(0);
    setPending(true);
    const followUp = messages.length > 0;
    countAsk("ask_question_sent", followUp);
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, cameFrom: cameFrom() }),
      });
      const result = await response.json();
      if (result.status === "privacy") {
        setMessages(messages);
        setQuestion(submitted);
        setPrivacy(result.answer);
      } else if (result.status === "answered") {
        setMessages([
          ...next,
          { role: "assistant", content: result.answer, signature: result.signature },
        ]);
        if (result.ref) setRefs((all) => ({ ...all, [next.length]: result.ref }));
        if (result.next) setNexts((all) => ({ ...all, [next.length]: result.next }));
        setJustAnswered(true);
        countAsk("ask_answered", followUp);
        if (next.length === 23) setFallback("This conversation has reached its limit.");
      } else {
        countAsk("ask_unavailable", followUp);
        setFallback(
          result.reason === "visitor_limit"
            ? "Ask Ed has reached its request limit."
            : "Ask Ed is unavailable right now.",
        );
      }
    } catch {
      countAsk("ask_unavailable", followUp);
      setFallback("Ask Ed is unavailable right now.");
    } finally {
      setPending(false);
    }
  }

  const turns = messages.flatMap((message, i) =>
    message.role === "user"
      ? [{ question: message.content, answer: messages[i + 1]?.content, ref: refs[i + 1], next: nexts[i + 1] }]
      : [],
  );
  return (
    // "ph-no-capture" keeps question and answer text out of click counts.
    <main ref={page} className="ask-ed ph-no-capture">
      <section className="ed-hero" data-talking={started || undefined}>
        <h1 aria-label="Ask Ed">
          <span aria-hidden="true">Ask</span>
          <EdSlot name="hero" />
          <span aria-hidden="true">Ed</span>
        </h1>
        <p className="ed-lead">
          <strong>Reduced Annual Loan Limit</strong>, previously called Schedule of Reductions
          (SOR). The rules keep changing. This is your place for answers.
        </p>
        <div className="ed-desk">
          <EdSlot name="rail" />
          <div>
            <ol ref={thread} className="ed-thread">
              {turns.map((turn, i) => (
                <li key={i}>
                  <p className="ed-question">{turn.question}</p>
                  {turn.answer && <Answer text={turn.answer} />}
                  {turn.answer && <NextLinks next={turn.next} />}
                  {turn.answer && <ShareRow label="Share this answer:" turns={[turn]} />}
                  {turn.ref && <Feedback key={turn.ref} answerRef={turn.ref} />}
                </li>
              ))}
            </ol>
            <div role="status">
              {pending ? (
                <p className="ed-thinking">{thinking[line]}</p>
              ) : justAnswered ? (
                <span className="sr-only">Ed answered.</span>
              ) : null}
            </div>
            <div className="ed-ask">
              {!enabled || fallback ? (
                <section className="ed-closed" aria-live="polite">
                  <p>{fallback || "Ask Ed is not available right now."}</p>
                  <div>
                    <Link to="/student">Student estimate</Link>
                    <a href={plugin}>Ask in ChatGPT</a>
                  </div>
                </section>
              ) : (
                <form onSubmit={send}>
                  <label htmlFor="sor-question" className="sr-only">
                    Your question about reduced loan limits
                  </label>
                  <div className="ed-form">
                    <textarea
                      id="sor-question"
                      value={question}
                      rows={1}
                      maxLength={2000}
                      aria-describedby="sor-privacy"
                      placeholder={turns.length ? "Ask a follow-up" : "Ask in your own words"}
                      onFocus={() => setTyping(true)}
                      onBlur={() => setTyping(false)}
                      onChange={(event) => setQuestion(event.target.value)}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          !event.shiftKey &&
                          !event.nativeEvent.isComposing
                        ) {
                          event.preventDefault();
                          event.currentTarget.form?.requestSubmit();
                        }
                      }}
                    />
                    <button type="submit" disabled={pending || !question.trim()}>
                      Ask
                    </button>
                  </div>
                  {privacy && (
                    <p className="ed-alert" role="alert">
                      {privacy}
                    </p>
                  )}
                </form>
              )}
            </div>
            {turns.filter((turn) => turn.answer).length > 1 && (
              <ShareRow label="Share this whole conversation:" turns={turns} />
            )}
            {!started && <ShareRow label="Share Ask Ed:" className="ed-sharing-page" />}
            <p id="sor-privacy" className="ed-note">
              Please leave out personal identifiers (PII). Not the U.S. Department of Education.{" "}
              <Link to="/privacy">Privacy</Link> and <Link to="/terms">Terms</Link>
            </p>
            {started && (
              <p className="ed-note">
                Ask Ed is an independent financial aid tool focused on the Reduced Annual Loan Limit
                (Schedule of Reductions). Your financial aid office makes the final decision.
              </p>
            )}
          </div>
        </div>
      </section>
      <AskStory />
    </main>
  );
}
