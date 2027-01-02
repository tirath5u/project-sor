import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { POSTHOG_KEY, POSTHOG_SCRIPT, analyticsConfig, cleanEvent, isTrackedPath } from "./siteAnalytics";

const event = (properties: Record<string, unknown>) => ({ event: "$pageview", properties });

describe("site analytics", () => {
  it("skips the bulk calculator", () => {
    for (const p of ["/bulk", "/bulk/x"]) expect(isTrackedPath(p), p).toBe(false);
    for (const p of ["/", "/ask", "/student", "/calculator", "/api-docs", "/mcp-guide"]) expect(isTrackedPath(p), p).toBe(true);
    expect(cleanEvent(event({ $current_url: "https://sor.myproduct.life/bulk?q=hello" }))).toBeNull();
    expect(cleanEvent(event({}))).toBeNull();
  });
  it("removes scenario facts from addresses, including heatmap keys", () => {
    const out = cleanEvent(event({
      $current_url: "https://sor.myproduct.life/student?credits=9#x",
      $elements: [{ attr__href: "/student?credits=9" }],
      $referrer: "https://www.google.com/search?q=private",
      $heatmap_data: { "https://sor.myproduct.life/student?credits=9": [{ x: 1 }] },
    }));
    expect(JSON.stringify(out)).not.toMatch(/credits=9|private|#x/);
    expect(out!.properties.$current_url).toBe("https://sor.myproduct.life/student");
  });
  it("uses no cookies, no recording, and reads only links and buttons", () => {
    expect(analyticsConfig).toMatchObject({
      cookieless_mode: "always",
      person_profiles: "never",
      disable_session_recording: true,
      autocapture: { element_allowlist: ["a", "button"] },
    });
  });
  it("counts Ask Ed visits without the question or the answer", () => {
    const out = cleanEvent(event({ $current_url: "https://sor.myproduct.life/ask?q=hello" }));
    expect(out!.properties.$current_url).toBe("https://sor.myproduct.life/ask");
    const page = readFileSync("src/routes/ask.tsx", "utf8");
    expect(page).toContain('className="ask-ed ph-no-capture"');
    const counts = page.match(/countAsk\([^)]*\)/g) ?? [];
    expect(counts.length).toBe(4);
    for (const call of counts) expect(call).toMatch(/^countAsk\("ask_[a-z_]+", followUp\)$/);
  });
  it("counts the progress checker without the numbers", () => {
    const box = readFileSync("src/components/student/ProgressCheck.tsx", "utf8");
    expect(box.match(/countTool\([^)]*\)/g)).toEqual(['countTool("progress_check")']);
  });
  it("accepts only a public project key", () => {
    expect(POSTHOG_KEY).toMatch(/^phc_\w+$/);
    expect(existsSync(`public${POSTHOG_SCRIPT}`)).toBe(true);
  });
  it("is described on the privacy page", () => {
    expect(readFileSync("src/routes/privacy.tsx", "utf8")).toContain("PostHog");
  });
});
