import { createFileRoute } from "@tanstack/react-router";
import { QuestionGuidePage, questionGuideHead } from "@/components/site/QuestionGuidePage";
import { NURSING_GUIDE } from "@/lib/guides/questionGuides";

export const Route = createFileRoute("/guides/nursing-professional-degree-loan-limits")({
  head: () => questionGuideHead(NURSING_GUIDE),
  component: () => <QuestionGuidePage guide={NURSING_GUIDE} />,
});
