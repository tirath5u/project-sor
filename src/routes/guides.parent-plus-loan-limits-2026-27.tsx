import { createFileRoute } from "@tanstack/react-router";
import { QuestionGuidePage, questionGuideHead } from "@/components/site/QuestionGuidePage";
import { PARENT_PLUS_GUIDE } from "@/lib/guides/questionGuides";

export const Route = createFileRoute("/guides/parent-plus-loan-limits-2026-27")({
  head: () => questionGuideHead(PARENT_PLUS_GUIDE),
  component: () => <QuestionGuidePage guide={PARENT_PLUS_GUIDE} />,
});
