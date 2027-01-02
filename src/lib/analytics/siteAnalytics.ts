/**
 * Page and click counts through PostHog. The project key is public by design (it can only send events).
 * No cookies, no browser storage, no screen recording, and nothing people type.
 */
/** The parts of a PostHog event this file touches. */
export type SiteEvent = { event: string; properties: Record<string, unknown>; $set?: unknown; $set_once?: unknown };

export const POSTHOG_KEY = "phc_z24tMg42kduHaTXeQGPqFPhx3h3iTPB9ScCUwjis9ETa";
export const POSTHOG_HOST = "https://us.i.posthog.com";
/** PostHog's own library, kept on this site so no outside script runs on pages with loan details. */
export const POSTHOG_SCRIPT = "/vendor/posthog-1.467.13.js";

/** Uploaded student lists stay out of analytics completely. */
const PRIVATE_PATHS = ["/bulk"];
export const isTrackedPath = (pathname: string) =>
  !PRIVATE_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

const pathOf = (value: unknown): string | null => {
  try {
    return new URL(String(value)).pathname;
  } catch {
    return null;
  }
};

/** Drop anything from a private page, and remove the part of an address after ? or #. */
export function cleanEvent(event: SiteEvent | null): SiteEvent | null {
  if (!event) return null;
  const props = event.properties ?? {};
  const path = pathOf(props.$current_url) ?? (typeof props.$pathname === "string" ? props.$pathname : null);
  if (!path || !isTrackedPath(path)) return null;
  const strip = (value: unknown): unknown => {
    if (typeof value === "string") return /^(https?:\/\/|\/)/.test(value) ? value.replace(/[?#].*$/, "") : value;
    if (Array.isArray(value)) return value.map(strip);
    if (value && typeof value === "object")
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [strip(k) as string, strip(v)]));
    return value;
  };
  return { ...event, properties: strip(props) as SiteEvent["properties"], $set: undefined, $set_once: undefined };
}

export const analyticsConfig = {
  api_host: POSTHOG_HOST,
  cookieless_mode: "always",
  person_profiles: "never",
  respect_dnt: true,
  autocapture: {
    dom_event_allowlist: ["click"],
    element_allowlist: ["a", "button"],
    // Calculator choices drawn as buttons are answers, so they are never recorded.
    css_selector_ignorelist: ['[role="radio"]', '[role="combobox"]', '[role="option"]', '[role="checkbox"]', '[role="switch"]', "[aria-pressed]"],
  },
  capture_pageview: "history_change",
  capture_pageleave: true,
  capture_heatmaps: true,
  capture_dead_clicks: false,
  capture_performance: false,
  capture_exceptions: false,
  disable_session_recording: true,
  disable_surveys: true,
  disable_product_tours: true,
  disable_conversations: true,
  advanced_disable_flags: true,
  disable_external_dependency_loading: true,
  before_send: cleanEvent,
};

type AskEvent = "ask_question_sent" | "ask_answered" | "ask_unavailable";
let client: { capture: (event: string, properties?: Record<string, unknown>) => void } | undefined;
/** Counts what happened on Ask Ed. Only fixed names and yes/no facts, never the question or the answer. */
export function countAsk(event: AskEvent, followUp: boolean): void {
  client?.capture(event, { follow_up: followUp });
}

/** Counts that a checker gave an answer. Only its fixed name, never the numbers typed. */
export function countTool(tool: "progress_check"): void {
  client?.capture("tool_used", { tool });
}

let started = false;
export async function startAnalytics(pathname: string): Promise<void> {
  if (started || !POSTHOG_KEY || window.location.hostname !== "sor.myproduct.life" || !isTrackedPath(pathname)) return;
  if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
  started = true;
  try {
    const { default: posthog } = await import(/* @vite-ignore */ new URL(POSTHOG_SCRIPT, window.location.origin).href);
    posthog.init(POSTHOG_KEY, analyticsConfig);
    client = posthog;
  } catch {
    // A blocked or failed analytics script must never affect the page.
  }
}
