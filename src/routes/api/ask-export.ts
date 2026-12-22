import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/ask-export")({
  server: {
    handlers: {
      GET: async ({ request }) => (await import("@/lib/ask/feedback.server")).handleExport(request),
    },
  },
});
