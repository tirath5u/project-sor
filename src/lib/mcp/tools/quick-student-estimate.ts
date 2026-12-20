import { defineTool } from "@lovable.dev/mcp-js";
import { quickStudentEstimate, quickStudentInputFields } from "@/lib/quick-student-estimate";

export default defineTool({
  name: "quick_student_estimate",
  title: "Estimate reduced Direct Loans for students",
  description: "Use first for student planning questions about reduced Direct Loans in standard semesters. Put the estimated annual amounts and every returned assumption together. Ask only the one or two returned askNext questions. Ask graduates what their school counts as full time; set graduateFullTimeUnknown only after they say they do not know. Show all three examples when supplied and do not call the 9-credit example the student's actual result. Never convert a reported previous loan into a confirmed interim exception. Use calculate_sor once institution-specific facts are available. Do not use for Pell, traditional final-period proration, paid history, or a final award. Do not send identifiers.",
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
