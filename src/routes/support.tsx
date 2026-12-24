import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";

export const Route = createFileRoute("/support")({
  component: SupportPage,
  head: () => ({
    meta: [
      { title: "Support: Questions About the SOR Calculator" },
      { name: "description", content: "Contact Project SOR about a calculation, a source, API or MCP access, or privacy. Include the scenario, never a student's name or ID, and get a plain reply." },
      { property: "og:title", content: "Support: Questions About the SOR Calculator" },
      { property: "og:description", content: "Contact Project SOR about a calculation, a source, API or MCP access, or privacy. Include the scenario, never a student's name or ID, and get a plain reply." },
      { property: "og:url", content: "https://sor.myproduct.life/support" },
      { name: "twitter:title", content: "Support: Questions About the SOR Calculator" },
      { name: "twitter:description", content: "Contact Project SOR about a calculation, a source, API or MCP access, or privacy. Include the scenario, never a student's name or ID, and get a plain reply." },
    ],
    links: [{ rel: "canonical", href: "https://sor.myproduct.life/support" }],
  }),
});

function SupportPage() {
  return (
    <main id="main">
      <PageHeader
        width="text"
        title="Support"
        summary="Questions about a result, source, or connection can be sent directly to the project publisher."
        crumbs={[{ label: "Calculators", to: "/" }, { label: "Support" }]}
      />
      <div className="mx-auto max-w-3xl space-y-9 px-4 py-10 text-sm leading-7 sm:px-6">
        <section>
          <h2 className="text-lg font-semibold text-foreground">Contact</h2>
          <a className="mt-3 inline-flex items-center gap-2 text-primary underline-offset-2 hover:underline" href="mailto:tirath@outlook.com">
            <Mail className="h-4 w-4" aria-hidden="true" /> tirath@outlook.com
          </a>
          <p className="mt-3 text-muted-foreground">Project SOR is published by Tirath Chhatriwala.</p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Report a calculation issue</h2>
          <p className="mt-3 text-muted-foreground">
            Include the award year, program calendar, loan-period scope, term credits, the result you expected,
            and the engine version or release ID shown with the result. A source citation or worked example helps.
            Do not send names, student IDs, birth dates, account numbers, passwords, or actual student records.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">What support can resolve</h2>
          <p className="mt-3 text-muted-foreground">
            I can review the calculator behavior and its source trail. Your school must determine official loan
            eligibility, COD status, remaining aggregate room, and final disbursement amounts.
          </p>
          <p className="mt-3 text-muted-foreground">
            You can also inspect the <Link to="/methodology" className="text-primary underline-offset-2 hover:underline">methodology</Link> and
            the <Link to="/mcp-guide" className="text-primary underline-offset-2 hover:underline">MCP connection guide</Link>.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Before you write</h2>
          <p className="mt-3 text-muted-foreground">Many questions from financial aid offices are answered on these pages.</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-muted-foreground">
            <li><Link to="/examples" className="text-primary underline-offset-2 hover:underline">Worked examples</Link> show the math for common enrollment patterns.</li>
            <li><Link to="/changes" className="text-primary underline-offset-2 hover:underline">What changed</Link> lists rule changes and what was updated in response.</li>
            <li><Link to="/releases" className="text-primary underline-offset-2 hover:underline">Releases</Link> lists each calculator version, so you can match the version shown with your result.</li>
            <li><Link to="/updates" className="text-primary underline-offset-2 hover:underline">Aid Rule Watch</Link> summarizes new federal aid notices.</li>
            <li><Link to="/ask" className="text-primary underline-offset-2 hover:underline">Ask Ed</Link> answers questions about reduced annual loan limits and shows the source.</li>
          </ul>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Where to send what</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>
              A result you believe is wrong: use the{" "}
              <a href="https://github.com/tirath5u/project-sor/issues/new?template=scenario-challenge.yml" target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-2 hover:underline">scenario challenge form</a>{" "}
              or email the details listed above.
            </li>
            <li>Using the calculator in your own software: see the <Link to="/api-docs" className="text-primary underline-offset-2 hover:underline">public API</Link>.</li>
            <li>How your information is handled: see the <Link to="/privacy" className="text-primary underline-offset-2 hover:underline">privacy page</Link> and the <Link to="/terms" className="text-primary underline-offset-2 hover:underline">terms</Link>.</li>
          </ul>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">What these tools are not</h2>
          <p className="mt-3 text-muted-foreground">
            Project SOR is an independent project. It is not affiliated with or endorsed by the U.S. Department of
            Education. Results are estimates, not awards. The tools do not originate loans in COD and do not read
            NSLDS records.
          </p>
        </section>
      </div>
    </main>
  );
}
