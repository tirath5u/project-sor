import { describe, expect, it } from "vitest";
import { buildOfficeShareUrl } from "./officeShare";

describe("buildOfficeShareUrl", () => {
  it("adds the three utm parameters and drops other query values", () => {
    const u = new URL(buildOfficeShareUrl("https://sor.myproduct.life", "/student"));
    expect(u.searchParams.get("utm_source")).toBe("share");
    expect(u.searchParams.get("utm_medium")).toBe("office");
    expect(u.searchParams.get("utm_campaign")).toBe("office_share");
    expect([...u.searchParams.keys()]).toHaveLength(3);
    expect(u.pathname).toBe("/student");
  });
});
