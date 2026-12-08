import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { buildUpdatesRss } from "@/lib/updates/rss";

export const Route = createFileRoute("/updates.xml")({
  server: {
    handlers: {
      GET: async () =>
        new Response(buildUpdatesRss(), {
          headers: {
            "Content-Type": "application/rss+xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        }),
    },
  },
});
