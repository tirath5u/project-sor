import { createFileRoute } from "@tanstack/react-router";
import "@tanstack/react-start";

function workerHeaders() {
  return {
    "Content-Type": "text/javascript; charset=utf-8",
    "Content-Security-Policy": "default-src 'none'; connect-src 'none'",
    "Cache-Control": "no-cache",
    "X-Content-Type-Options": "nosniff",
  };
}

export const Route = createFileRoute("/bulk-worker.js")({
  server: {
    handlers: {
      GET: async () => {
        const { default: source } = await import("virtual:sor-bulk-worker");
        return new Response(source, { headers: workerHeaders() });
      },
      HEAD: () => new Response(null, { headers: workerHeaders() }),
    },
  },
});
