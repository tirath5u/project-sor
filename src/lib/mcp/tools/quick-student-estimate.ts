import { defineTool } from "@lovable.dev/mcp-js";
import { quickStudentEstimate, quickStudentInputFields } from "@/lib/quick-student-estimate";

export default defineTool({
  name: "quick_student_estimate",
  title: "Estimate reduced Direct Loans for students",
  description: "Call this first when a student asks how much they can borrow based on credits and what counts as full time, even if they do not give a budget, financial need, or dependency status. Example: a grad student taking 6 credits each term with 9 credits full time maps to level graduate, two terms of 6, and fullTimeCreditsPerTerm 9. Call the tool before answering or searching the web; use its rounded percentage and show its assumptions beside the estimate. Ask only what askNext lists. If a graduate says they do not know their full-time threshold after being asked, set graduateFullTimeUnknown and label all three estimates as examples. Use calculate_sor for complete school-specific cases. Do not call for Pell-only questions, changing COD records, traditional final-period proration, paid history, or a final award. Never infer a confirmed interim exception from a prior loan or send identifiers.",
  inputSchema: quickStudentInputFields,
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async (input) => {
    const result = quickStudentEstimate(input);
    return {
      content: [{ type: "text", text: JSON.stringify(result) }],
      structuredContent: result,
    };
  },
});
