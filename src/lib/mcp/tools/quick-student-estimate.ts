import { defineTool } from "@lovable.dev/mcp-js";
import { quickStudentEstimate, quickStudentInputFields } from "@/lib/quick-student-estimate";

export default defineTool({
  name: "quick_student_estimate",
  title: "Estimate reduced Direct Loans for students",
  description: "Estimates a student's reduced annual Direct Loan limit using credit load per term and the school's full-time credit threshold. School budget inputs such as cost of attendance, other aid, and financial need are optional. Returns the rounded reduction percentage, estimated annual amounts, assumptions, and follow-up questions. For example, a graduate student taking 6 credits in each of two terms with 9 credits full time maps to level graduate, two terms of 6, and fullTimeCreditsPerTerm 9. The estimate does not determine a final award, address Pell Grants or traditional remaining-period proration, or change COD records. Student identifiers are not accepted.",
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
