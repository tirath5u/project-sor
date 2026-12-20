import { createFileRoute } from "@tanstack/react-router";
import "@tanstack/react-start";
import { corsPreflightResponse, errorResponse, jsonResponse, methodNotAllowedResponse, resolveRequestId } from "@/lib/api-errors";
import { quickStudentEstimate } from "@/lib/quick-student-estimate";
import { checkRateLimit } from "@/lib/rate-limit";

const maxBody = 8192;

export async function handleQuickStudentRequest(request: Request) {
  const requestId = resolveRequestId(request);
  const rate = await checkRateLimit(request);
  if (!rate.allowed) return errorResponse("rate_limited", "Rate limit exceeded.", undefined, { "Retry-After": String(rate.retryAfterSec) }, requestId);
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
    return errorResponse("unsupported_media_type", "Content-Type must be application/json.", undefined, undefined, requestId);
  }
  if (Number(request.headers.get("content-length")) > maxBody) {
    return errorResponse("payload_too_large", "Student estimate request is too large.", undefined, undefined, requestId);
  }
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > maxBody) {
      return errorResponse("payload_too_large", "Student estimate request is too large.", undefined, undefined, requestId);
    }
    body = JSON.parse(raw);
  } catch {
    return errorResponse("invalid_input", "Request body is not valid JSON.", undefined, undefined, requestId);
  }
  const result = quickStudentEstimate(body);
  return jsonResponse(result, {
    status: "invalidInput" in result ? 422 : 200,
    headers: { "X-Request-Id": requestId },
  });
}

export const Route = createFileRoute("/api/public/v2/student-quick")({
  server: { handlers: {
    OPTIONS: async () => corsPreflightResponse(),
    GET: async ({ request }) => methodNotAllowedResponse(["POST", "OPTIONS"], resolveRequestId(request)),
    POST: async ({ request }) => handleQuickStudentRequest(request),
  } },
});
