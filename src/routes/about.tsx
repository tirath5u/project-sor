import { createFileRoute, Link, type LinkProps } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { POSITIONING } from "@/content/work";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => ({
    meta: [
      { title: "About Tirath - Product Management in Higher Ed Technology" },
      {
        name: "description",
        content:
          "I'm Tirath Chhatriwala, a product manager in higher ed. I build free federal student aid tools that show their math and link to the official source.",
      },
      {
        property: "og:title",
        content: "About - Tirath Chhatriwala, product in federal student aid",
      },
      {
        property: "og:description",
        content:
          "I'm Tirath Chhatriwala, a product manager in higher ed. I build free federal student aid tools that show their math and link to the official source.",
      },
      { property: "og:type", content: "profile" },
      { property: "og:url", content: "https://sor.myproduct.life/about" },
      {
        name: "twitter:title",
        content: "About - Tirath Chhatriwala, product in federal student aid",
      },
      {
        name: "twitter:description",
        content:
          "I'm Tirath Chhatriwala, a product manager in higher ed. I build free federal student aid tools that show their math and link to the official source.",
      },
    ],
    links: [{ rel: "canonical", href: "https://sor.myproduct.life/about" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Person",
          name: "Tirath Chhatriwala",
          jobTitle: "Product Manager",
          url: "https://sor.myproduct.life/about",
          sameAs: ["https://www.linkedin.com/in/tirath-c-7228b814/"],
          knowsAbout: [
            "Federal student aid",
            "Direct Loan Schedule of Reductions",
            "Common Origination and Disbursement",
            "Product management",
          ],
        }),
      },
    ],
  }),
});

const TOOLS: { to: LinkProps["to"]; label: string; line: string }[] = [
  { to: "/calculator", label: "Staff calculator", line: "One student, term by term, with every step of the reduction shown." },
  { to: "/bulk", label: "Bulk calculator", line: "A whole list of students from a CSV or Excel file." },
  { to: "/compare", label: "Compare two scenarios", line: "See what changes between two enrollment patterns or distribution methods." },
  { to: "/student", label: "Student estimate", line: "A short answer you can point students and families to." },
  { to: "/updates", label: "Aid Rule Watch", line: "New federal aid notices in plain English." },
  { to: "/api-docs", label: "Public API", line: "Run the same calculation from your own software." },
  { to: "/reconciliation", label: "Reconciliation learning lab", line: "Six fictional cases that move from a mismatch between two systems to a next step." },
];

const PRINCIPLES = [
  {
    title: "Show the source",
    body: "Every number links back to an official source. Where the rule is unsettled, the tool says so instead of guessing.",
  },
  {
    title: "Same math for everyone",
    body: "Students get a short answer and financial aid staff get every step. Both come from the same tested calculator.",
  },
  {
    title: "Easy to check",
    body: "The examples, the code, and the calculator's rules are public. If I got something wrong, you can show me with a real case.",
  },
  {
    title: "Keep it current",
    body: "Federal guidance keeps changing. Each release lists what changed and is tested against earlier results.",
  },
];

function AboutPage() {
  return (
    <main id="main">
      <PageHeader
        width="page"
        title="Hi, I'm Tirath Chhatriwala"
        summary={POSITIONING}
        crumbs={[{ label: "Calculators", to: "/" }, { label: "About" }]}
      />
      <div className="mx-auto max-w-[1100px] space-y-10 px-4 py-10 sm:px-6">
        <section className="grid gap-4 sm:grid-cols-2">
          {PRINCIPLES.map((item) => (
            <div key={item.title} className="rounded-2xl border border-border bg-card p-6">
              <h2 className="font-display text-xl font-semibold">{item.title}</h2>
              <p className="mt-2 text-base leading-7">{item.body}</p>
            </div>
          ))}
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold">What is here for financial aid offices</h2>
          <p className="mt-2 max-w-3xl text-base leading-7">
            The One Big Beautiful Bill Act changed annual Direct Loan limits and requires schools to apply a
            Schedule of Reductions for less than full-time enrollment starting in 2026-27. These tools give
            offices a shared, public reference for that calculation.
          </p>
          <ul className="mt-5 grid gap-x-10 gap-y-4 sm:grid-cols-2">
            {TOOLS.map((tool) => (
              <li key={tool.label} className="text-base leading-7">
                <Link to={tool.to} className="font-semibold text-primary underline-offset-2 hover:underline">
                  {tool.label}
                </Link>
                <span className="block text-muted-foreground">{tool.line}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold">What these tools are not</h2>
          <p className="mt-2 max-w-3xl text-base leading-7">
            This is an independent project. It is not affiliated with or endorsed by the U.S. Department of
            Education. Results are estimates, not awards. The tools do not originate loans in COD and do not read
            NSLDS records, and your school makes the final decision. Parts of 2026-27 still depend on open
            federal guidance, and those items are flagged where they affect a result.
          </p>
          <p className="mt-2 max-w-3xl text-base leading-7">
            Found a result you disagree with? <Link to="/support" className="text-primary underline-offset-2 hover:underline">Support</Link> explains what to send.
          </p>
        </section>

        <section className="rounded-2xl border border-border bg-muted/40 p-6 sm:p-8">
          <h2 className="font-display text-xl font-semibold">Where to go next</h2>
          <div className="mt-5 flex flex-wrap gap-3 text-sm font-medium">
            <Link
              to="/work"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Case studies <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              to="/methodology"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-4 py-2 transition-colors hover:bg-muted"
            >
              Our method and sources
            </Link>
            <a
              href="https://www.linkedin.com/in/tirath-c-7228b814/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-4 py-2 transition-colors hover:bg-muted"
            >
              LinkedIn <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
