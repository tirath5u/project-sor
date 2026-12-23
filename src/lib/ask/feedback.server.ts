import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { privateInput } from "./private-input";
import { redact } from "./question-log.server";

const Feedback = z
  .object({
    ref: z.string().uuid(),
    rating: z.enum(["yes", "partly", "no"]),
    comment: z.string().trim().max(1000).optional(),
  })
  .strict();
const noStore = { "Cache-Control": "no-store" };
type Rpc = (
  name: string,
  args: object,
) => { abortSignal: (signal: AbortSignal) => PromiseLike<{ error: unknown }> };

/** Adds a rating, and an optional comment, to a question that was already saved. */
export async function handleFeedback(request: Request) {
  const done = (status: string, code = 200) =>
    Response.json({ status }, { status: code, headers: noStore });
  if (request.headers.get("origin") !== new URL(request.url).origin) return done("invalid", 403);
  try {
    const raw = await request.text();
    if (raw.length > 6000) return done("invalid", 413);
    const parsed = Feedback.safeParse(JSON.parse(raw));
    if (!parsed.success) return done("invalid", 400);
    const { ref, rating, comment } = parsed.data;
    if (comment && privateInput.test(comment)) return done("privacy");
    if (request.headers.get("x-ask-test") === "1") return done("saved");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rpc = supabaseAdmin.rpc.bind(supabaseAdmin) as unknown as Rpc;
    const { error } = await rpc("rate_ask_question", {
      p_ref: ref,
      p_rating: rating,
      p_comment: comment ? redact(comment) : null,
    }).abortSignal(AbortSignal.timeout(3000));
    return done(error ? "unavailable" : "saved");
  } catch {
    return done("unavailable");
  }
}

const digest = (text: string) => createHash("sha256").update(text).digest();

/** The owner's weekly download. Off unless ASK_EXPORT_KEY is set, and it needs that key. */
export async function handleExport(request: Request, key = process.env["ASK_EXPORT_KEY"]?.trim()) {
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!key || key.length < 24 || !timingSafeEqual(digest(given), digest(key)))
    return new Response("Not found", { status: 404, headers: noStore });
  const after = Number(new URL(request.url).searchParams.get("after") ?? 0);
  if (!Number.isSafeInteger(after) || after < 0)
    return Response.json({ status: "invalid" }, { status: 400, headers: noStore });
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("ask_questions")
    .select("*")
    .gt("id", after)
    .order("id")
    .limit(1000);
  if (error) return Response.json({ status: "unavailable" }, { status: 503, headers: noStore });
  return Response.json(
    { rows: data.map((row) => ({ ...row, ref: undefined })) },
    { headers: noStore },
  );
}
