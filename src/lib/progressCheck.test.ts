import { describe, expect, it } from "vitest";
import { checkProgress } from "./progressCheck";

const base = { tried: 24, passed: 21, neededPace: 67, gpa: null, neededGpa: 2 };

describe("checkProgress", () => {
  it("matches the table on the failed-class guide", () => {
    expect(checkProgress(base)).toMatchObject({
      pace: 87.5,
      paceStatus: "meets",
      creditsToCatchUp: 0,
    });
    expect(checkProgress({ ...base, passed: 18 })).toMatchObject({ pace: 75, paceStatus: "meets" });
    expect(checkProgress({ ...base, passed: 15 })).toMatchObject({
      pace: 62.5,
      paceStatus: "below",
    });
  });
  it("gives the fewest credits that reach the pace", () => {
    for (let tried = 1; tried <= 60; tried++)
      for (let passed = 0; passed <= tried; passed++) {
        const n = checkProgress({ ...base, tried, passed })!.creditsToCatchUp;
        expect(100 * (passed + n)).toBeGreaterThanOrEqual(67 * (tried + n));
        if (n > 0) expect(100 * (passed + n - 1)).toBeLessThan(67 * (tried + n - 1));
      }
  });
  it("calls two thirds against 67% too close to call", () => {
    expect(checkProgress({ ...base, passed: 16 })).toMatchObject({
      pace: 66.6,
      paceStatus: "close",
    });
  });
  it("checks the GPA only when one is given", () => {
    expect(checkProgress(base)!.gpaStatus).toBeNull();
    expect(checkProgress({ ...base, gpa: 1.95 })!.gpaStatus).toBe("below");
    expect(checkProgress({ ...base, gpa: 2 })!.gpaStatus).toBe("meets");
  });
  it("gives no answer for numbers that can't be right", () => {
    for (const bad of [
      { tried: 0 },
      { passed: 25 },
      { passed: -1 },
      { neededPace: 100 },
      { tried: NaN },
      { gpa: 9 },
    ])
      expect(checkProgress({ ...base, ...bad })).toBeNull();
  });
});
