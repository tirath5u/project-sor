import { expect, it } from "vitest";
import { ASK_LINK, turnText } from "./share";

it("copies each question with its full answer, source link, and the site address", () => {
  const text = turnText([
    { question: "One?", answer: "First.\n\nhttps://fsapartners.ed.gov/a.pdf" },
    { question: "Still waiting?" },
    { question: "Two?", answer: "Second." },
  ]);
  expect(text).toContain(
    "Question: One?\n\nAnswer from Ask Ed:\nFirst.\n\nhttps://fsapartners.ed.gov/a.pdf",
  );
  expect(text).toContain("Question: Two?");
  expect(text).not.toContain("Still waiting?");
  expect(text.endsWith(ASK_LINK)).toBe(true);
});
