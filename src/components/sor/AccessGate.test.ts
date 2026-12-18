import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import {
  createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider,
} from "@tanstack/react-router";
import { afterEach, expect, it, vi } from "vitest";
import { AccessGate } from "./AccessGate";
import { Route as staff } from "@/routes/index";
import { TooltipProvider } from "@/components/ui/tooltip";

vi.mock("@/lib/gate.functions", () => ({
  getGateStatus: async () => ({ gateEnabled: true, unlocked: false }),
}));

afterEach(() => vi.unstubAllEnvs());

async function renderPage(path: string, gated = true) {
  vi.stubEnv("SITE_GATE_ENABLED", "true");
  vi.stubEnv("SITE_PASSWORD", "test-only");
  const root = createRootRoute({
    component: () => h(TooltipProvider, {
      children: gated ? h(AccessGate, { children: h(Outlet) }) : h(Outlet),
    }),
  });
  const page = createRoute({
    getParentRoute: () => root,
    path,
    component: path === "/" ? staff.options.component : () => h("h1", null, "Public guide"),
  });
  const router = createRouter({
    routeTree: root.addChildren([page]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await router.load();
  return renderToString(h(RouterProvider, { router }));
}

it("omits staff calculator HTML before session confirmation for a locked visitor", async () => {
  const title = "Schedule of Reductions - One Big Beautiful Bill";
  expect(await renderPage("/", false)).toContain(title);
  const html = await renderPage("/");
  expect(html).toContain("Checking access...");
  expect(html.includes(title)).toBe(false);
  expect(html.includes("<input")).toBe(false);
});

it.each(["/student", "/guides/example", "/changes"])("renders public content at %s during SSR", async path => {
  expect(await renderPage(path)).toContain("Public guide");
});
