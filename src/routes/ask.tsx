import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const status = createServerFn({ method: "GET" }).handler(async () =>
  (await import("@/lib/ask/ask.server")).askEnabled());
const plugin = "https://chatgpt.com/plugins/plugin_asdk_app_6ac5658b32908191b846907bb1ef577d";
type Message = { role: "user" | "assistant"; content: string; signature?: string };

export const Route = createFileRoute("/ask")({
  loader: () => status(),
  head: () => ({ meta: [{ title: "Ask Ed | Direct Loan estimates" }, { name: "description", content: "Ask about the reduced annual Direct Loan limit for less-than-full-time enrollment." }] }),
  component: AskPage,
});

// Only links to the official Education Department site become clickable.
function withLinks(text: string) {
  return text.split(/(https:\/\/fsapartners\.ed\.gov\/\S+)/).map((part, i) => i % 2
    ? <a key={i} href={part} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-4">{part.endsWith(".pdf") ? "Open the ED FAQ" : "Open the FSA Handbook chapter"}</a> : part);
}

function AskPage() {
  const enabled = Route.useLoaderData();
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);
  const [fallback, setFallback] = useState("");
  const [privacy, setPrivacy] = useState("");
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question.trim() || pending || fallback) return;
    const submitted = question.trim();
    const next: Message[] = [...messages, { role: "user", content: submitted }];
    setMessages(next);
    setQuestion("");
    setPrivacy("");
    setPending(true);
    try {
      const response = await fetch("/api/ask", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const result = await response.json();
      if (result.status === "privacy") {
        setMessages(messages);
        setQuestion(submitted);
        setPrivacy(result.answer);
      } else if (result.status === "answered") {
        setMessages([...next, { role: "assistant", content: result.answer, signature: result.signature }]);
        if (next.length === 23) setFallback("This conversation has reached its limit.");
      } else {
        setFallback(result.reason === "visitor_limit" ? "Ask Ed has reached its request limit." : "Ask Ed is unavailable right now.");
      }
    } catch {
      setFallback("Ask Ed is unavailable right now.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold text-foreground">Ask Ed</h1>
      <p className="mt-2 text-muted-foreground">How part-time enrollment changes your federal Direct Loan limit</p>
      {messages.length > 0 && (
        <ol aria-live="polite" className="mt-6 space-y-4">
          {messages.map((message, i) => <li key={i} className="min-w-0 border-b pb-4">
            <p className="mb-1 text-sm font-semibold">{message.role === "user" ? "You" : "Ask Ed"}</p>
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{message.role === "user" ? message.content : withLinks(message.content)}</p>
          </li>)}
        </ol>
      )}
      {!enabled || fallback ? (
        <section className="mt-6 border-y py-5" aria-live="polite">
          <p>{fallback || "Ask Ed is not available right now."}</p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-primary">
            <Link to="/student" className="underline underline-offset-4">Student estimate</Link>
            <a href={plugin} className="inline-flex items-center gap-1 underline underline-offset-4">Ask in ChatGPT <ArrowUpRight className="size-4" /></a>
          </div>
        </section>
      ) : (
        <form onSubmit={send} className="mt-6">
          <label htmlFor="sor-question" className="text-sm font-medium">Your question</label>
          <div className="mt-2 flex items-end gap-2">
            <textarea id="sor-question" value={question} onChange={(event) => setQuestion(event.target.value)}
              rows={3} maxLength={2000} className="min-w-0 flex-1 rounded-md border bg-background p-3 text-sm"
              aria-describedby="sor-privacy" />
            <Button size="icon" type="submit" aria-label="Send question" title="Send question" disabled={pending || !question.trim()}><ArrowUp className="size-4" /></Button>
          </div>
          <p id="sor-privacy" className="mt-2 text-sm text-muted-foreground">Questions are saved to improve Ask Ed and are sent to an outside AI service. Do not include names, IDs, or school names. <Link to="/privacy" className="underline">Privacy</Link></p>
          {privacy && <p className="mt-2 text-sm" role="alert">{privacy}</p>}
          {pending && <p className="mt-2 text-sm" role="status">Working on your answer...</p>}
        </form>
      )}
      <footer className="mt-6 text-sm text-muted-foreground">Ask Ed is an independent tool. It is not the U.S. Department of Education (ED). Estimate for planning. Not official guidance. Your financial aid office makes the final decision.</footer>
    </main>
  );
}
