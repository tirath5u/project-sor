import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/ask")({
  server: {
    handlers: {
      POST: async ({ request }) => (await import("@/lib/ask/ask.server")).handleAsk(request),
    },
  },
});
