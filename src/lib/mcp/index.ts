import { defineMcp } from "@lovable.dev/mcp-js";
import calculateSorTool from "./tools/calculate-sor";
import listScenariosTool from "./tools/list-scenarios";
import compareSorTool from "./tools/compare-sor";
import advancedStudentEstimateTool from "./tools/advanced-student-estimate";
import quickStudentEstimateTool from "./tools/quick-student-estimate";
import checkLoanLimitExceptionTool from "./tools/check-loan-limit-exception";
import { MCP_VERSION } from "@/lib/sor.version";

export default defineMcp({
  name: "project-sor-mcp",
  title: "Project SOR: Schedule of Reductions",
  version: MCP_VERSION,
  instructions:
    "For student planning questions in standard semesters, use quick_student_estimate first. Show its assumptions beside the estimate and keep illustrative answers labeled. Use calculate_sor once you have school-specific facts. " +
    "Public MCP server for the reduction in annual Direct Loan limits for less-than-full-time enrollment (often called the Schedule of Reductions, or SOR), 2026-27 award year forward. Rules follow the 2026-27 FSA Handbook Vol. 8 (Dec. 10, 2026), the July 2026 ED FAQ, 34 CFR 685.203(m), and clarifications from the December 2026 FSA Training Conference. Use calculate_sor for one case, compare_sor for two, advanced_student_estimate for a student projection, list_scenarios for published and conference examples, and check_loan_limit_exception for a review-only exception triage. Read the status and review warnings before using any amount. A calculated result can include two one-dollar term placements or a Grad PLUS basis conflict. Show both choices when present; the modeled split and the default FAQ basis are not school decisions. Set gradPlusBasis to handbook only when the user or school names the Handbook method. A single-term award hold for another term's payment history returns no dollars. Missing dollars never mean zero eligibility. Under the proportional method, a below-half-time term's unavailable share is not shifted to another term. The equal method divides among eligible payment periods only; neither method pays a below-half-time term. This is decision support, not an official Department of Education calculator. Verify aggregate limits, COD, R2T4, and final packaging separately. In student-facing answers, say your school must confirm the full-time credits for the academic year or loan period. Do not repeat API field names or raw fixture flags. Never send student identifiers.",
  tools: [
    calculateSorTool,
    quickStudentEstimateTool,
    listScenariosTool,
    compareSorTool,
    advancedStudentEstimateTool,
    checkLoanLimitExceptionTool,
  ],
});
