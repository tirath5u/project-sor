import { createFileRoute } from "@tanstack/react-router";
import { QuestionGuidePage, questionGuideHead } from "@/components/site/QuestionGuidePage";
import { PROGRESS_APPEAL_GUIDE } from "@/lib/guides/questionGuides";

export const Route = createFileRoute("/guides/financial-aid-suspension-sap-appeal")({
  head: () => questionGuideHead(PROGRESS_APPEAL_GUIDE),
  component: () => <QuestionGuidePage guide={PROGRESS_APPEAL_GUIDE} />,
});
