import { createFileRoute } from "@tanstack/react-router";
import { QuestionGuidePage, questionGuideHead } from "@/components/site/QuestionGuidePage";
import { HALF_TIME_GUIDE } from "@/lib/guides/questionGuides";

export const Route = createFileRoute("/guides/what-is-half-time-enrollment")({
  head: () => questionGuideHead(HALF_TIME_GUIDE),
  component: () => <QuestionGuidePage guide={HALF_TIME_GUIDE} />,
});
