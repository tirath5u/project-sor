import { defineMcp } from "@lovable.dev/mcp-js";
import calculateSorTool from "./tools/calculate-sor";
import listScenariosTool from "./tools/list-scenarios";
import compareSorTool from "./tools/compare-sor";
import advancedStudentEstimateTool from "./tools/advanced-student-estimate";
import checkLoanLimitExceptionTool from "./tools/check-loan-limit-exception";
import { MCP_VERSION } from "@/lib/sor.version";

export default defineMcp({
  name: "project-sor-mcp",
  title: "Project SOR: Schedule of Reductions",
  version: MCP_VERSION,
  instructions:
    "Public MCP server for the reduction in annual Direct Loan limits for less-than-full-time enrollment (often called the Schedule of Reductions, or SOR), 2026-27 award year forward. Rules follow the 2026-27 FSA Handbook Vol. 8 (Dec. 10, 2026), the July 2026 ED FAQ, 34 CFR 685.203(m), and clarifications from the December 2026 FSA Training Conference. Use calculate_sor for one case, compare_sor for two, advanced_student_estimate for a student projection, list_scenarios for published and conference examples, and check_loan_limit_exception for a review-only exception triage. Read the status before any amount: calculated, needs_input (answer the follow-up question), not_required (the calendar is excluded: nonterm, clock hour, or BBAY 3 non-SE9W), review_required (show both amounts when ED guidance conflicts, such as Grad PLUS), or blocked. Missing dollars never mean zero eligibility. Unavailable amounts belong to a term below half time and are not shifted to other terms. This is decision support, not an official Department of Education calculator. Verify aggregate limits, COD, R2T4, and final packaging separately. Never send student identifiers.",
  tools: [
    calculateSorTool,
    listScenariosTool,
    compareSorTool,
    advancedStudentEstimateTool,
    checkLoanLimitExceptionTool,
  ],
});
