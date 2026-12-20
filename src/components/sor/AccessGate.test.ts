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

async function renderPage(path: string, gated = true, serverStatus?: { unlocked: boolean }) {
  vi.stubEnv("SITE_GATE_ENABLED", "true");
  vi.stubEnv("SITE_PASSWORD", "test-only");
  const root = createRootRoute({
    ...(serverStatus ? { loader: () => serverStatus } : {}),
    component: () => h(TooltipProvider, {
      children: gated ? h(AccessGate, { children: h(Outlet) }) : h(Outlet),
    }),
  });
  const page = createRoute({
    getParentRoute: () => root,
    path,
    component: path === "/" ? staff.options.component : () => h("h1", null, "Test page"),
  });
  const router = createRouter({
    routeTree: root.addChildren([page]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await router.load();
  return renderToString(h(RouterProvider, { router }));
}

it("renders the public calculator without checking the staff password", async () => {
  const html = await renderPage("/");
  expect(html).toContain("Schedule of Reductions - One Big Beautiful Bill");
  expect(html.includes("Checking access...")).toBe(false);
  expect(html.includes("Access password")).toBe(false);
});

it("omits staff page HTML before session confirmation for a locked visitor", async () => {
  const html = await renderPage("/compare");
  expect(html).toContain("Checking access...");
  expect(html.includes("Test page")).toBe(false);
  expect(html.includes("<input")).toBe(false);
});

it.each(["/student", "/guides/example", "/changes"])("renders public content at %s during SSR", async path => {
  expect(await renderPage(path)).toContain("Test page");
});

it("sends a locked visitor the password form and no staff page HTML", async () => {
  const html = await renderPage("/compare", true, { unlocked: false });
  expect(html).toContain("Access password");
  expect(html.includes("Test page")).toBe(false);
});

it("server renders a staff page once the server confirms access", async () => {
  const html = await renderPage("/compare", true, { unlocked: true });
  expect(html).toContain("Test page");
  expect(html.includes("Access password")).toBe(false);
});
