import { createFileRoute } from "@tanstack/react-router";
import { QuestionGuidePage, questionGuideHead } from "@/components/site/QuestionGuidePage";
import { FORMULA_GUIDE } from "@/lib/guides/questionGuides";

export const Route = createFileRoute("/guides/sor-calculation-formula")({
  head: () => questionGuideHead(FORMULA_GUIDE),
  component: () => <QuestionGuidePage guide={FORMULA_GUIDE} />,
});
