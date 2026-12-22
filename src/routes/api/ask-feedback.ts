import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/ask-feedback")({
  server: {
    handlers: {
      POST: async ({ request }) =>
        (await import("@/lib/ask/feedback.server")).handleFeedback(request),
    },
  },
});
