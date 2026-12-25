import { createFileRoute } from "@tanstack/react-router";
import { QuestionGuidePage, questionGuideHead } from "@/components/site/QuestionGuidePage";
import { PRIVATE_LOAN_GUIDE } from "@/lib/guides/questionGuides";

export const Route = createFileRoute("/guides/before-a-private-student-loan")({
  head: () => questionGuideHead(PRIVATE_LOAN_GUIDE),
  component: () => <QuestionGuidePage guide={PRIVATE_LOAN_GUIDE} />,
});
