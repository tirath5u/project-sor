import { createFileRoute } from "@tanstack/react-router";
import { QuestionGuidePage, questionGuideHead } from "@/components/site/QuestionGuidePage";
import { ProgressCheck } from "@/components/student/ProgressCheck";
import { FAILED_CLASS_GUIDE } from "@/lib/guides/questionGuides";

export const Route = createFileRoute("/guides/failed-class-student-loan")({
  head: () => questionGuideHead(FAILED_CLASS_GUIDE),
  component: () => <QuestionGuidePage guide={FAILED_CLASS_GUIDE} tool={<ProgressCheck />} />,
});
