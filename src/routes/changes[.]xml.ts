import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { buildChangesRss } from "@/lib/changes/rss";

export const Route = createFileRoute("/changes.xml")({
  server: {
    handlers: {
      GET: async () =>
        new Response(buildChangesRss(), {
          headers: {
            "Content-Type": "application/rss+xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        }),
    },
  },
});
