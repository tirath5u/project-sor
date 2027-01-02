import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/site/PageHeader";

export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
  head: () => ({
    meta: [
      { title: "Privacy Policy: SOR Calculator, Ask Ed, API, and MCP" },
      { name: "description", content: "How Project SOR handles calculator, Ask Ed, API, and MCP requests: what is processed, what is kept and for how long, and why student names never belong here." },
      { property: "og:title", content: "Privacy Policy: SOR Calculator, Ask Ed, API, and MCP" },
      { property: "og:description", content: "How Project SOR handles calculator, Ask Ed, API, and MCP requests: what is processed, what is kept and for how long, and why student names never belong here." },
      { property: "og:url", content: "https://sor.myproduct.life/privacy" },
      { name: "twitter:title", content: "Privacy Policy: SOR Calculator, Ask Ed, API, and MCP" },
      { name: "twitter:description", content: "How Project SOR handles calculator, Ask Ed, API, and MCP requests: what is processed, what is kept and for how long, and why student names never belong here." },
    ],
    links: [{ rel: "canonical", href: "https://sor.myproduct.life/privacy" }],
  }),
});

function PrivacyPage() {
  return (
    <main id="main">
      <PageHeader
        width="text"
        title="Privacy"
        summary="Project SOR needs scenario facts to calculate an estimate. It does not need a student's identity."
        crumbs={[{ label: "Calculators", to: "/" }, { label: "Privacy" }]}
      />
      <div className="mx-auto max-w-3xl space-y-9 px-4 py-10 text-sm leading-7 sm:px-6">
        <p className="text-muted-foreground">Effective December 27, 2026. Publisher: Tirath Chhatriwala, <a className="text-primary underline-offset-2 hover:underline" href="mailto:tirath@outlook.com">tirath@outlook.com</a>.</p>
        <section>
          <h2 className="text-lg font-semibold text-foreground">What you provide</h2>
          <p className="mt-3 text-muted-foreground">
            Calculator, REST API, and MCP requests may contain award year, grade level, enrollment credits,
            cost of attendance, other aid, paid history, and other scenario facts. The calculation endpoints
            process these facts to return a result or a request for more information. They are not designed to
            collect names, student IDs, Social Security numbers, birth dates, or account credentials. Do not enter them.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Storage and retention</h2>
          <p className="mt-3 text-muted-foreground">
            The SOR calculation code does not intentionally write calculation request bodies to an application
            database. API rate limiting keeps a daily-salted hash derived from the connection address in worker
            memory; it is not a durable student record. The Compare page can save its form and result in your
            browser's local storage until you clear them or your browser data. Other local settings remember
            dismissed notices and lifecycle selections until you clear browser data.
          </p>
          <p className="mt-3 text-muted-foreground">
            A separate public lab uses a hashed visitor value for usage limits in a Supabase database. Its
            cleanup runs when new reservations are made and removes records older than roughly two days at
            that point; there is no guaranteed deletion time if the lab receives no later requests.
          </p>
          <p className="mt-3 text-muted-foreground">
            The calculator API and MCP tools do not call the AI Gateway. The reconciliation lab does. Its browser
            request contains only a scenario ID; the server sends prewritten fictional scenario facts, computed
            figures, and retrieved fictional passages to the Gateway. In the project logs reviewed, a Gateway
            request body containing that fixture content was retrievable in redacted or truncated form. A
            project-level Gateway query reached back 180 days, but that does not establish when data is deleted.
          </p>
          <p className="mt-3 text-muted-foreground">
            Accessible server-log samples showed request time, method, URL, status, and MCP tool-event metadata,
            not calculation bodies or tool arguments. Lovable confirmed that requests to the published site,
            API, and MCP endpoint carry the visitor's IP address, headers, URL, and timestamp at its hosting
            layer. Lovable has not confirmed whether that layer retains request bodies or MCP tool arguments.
            Its log viewer's five-day viewing range is not a deletion period. Lovable does not publish or
            confirm deletion periods for hosting request logs, MCP tool-event logs, CDN connection logs, or AI
            Gateway request bodies. These provider-held records are governed by Lovable's
            <a className="ml-1 text-primary underline-offset-2 hover:underline" href="https://lovable.dev/privacy">Privacy Policy</a>
            {" "}and its <a className="text-primary underline-offset-2 hover:underline" href="https://trust.lovable.dev/subprocessors">subprocessor list</a>.
            The AI app context setting controls whether AI request and response content is kept for debugging;
            it does not control hosting logs. No fixed provider deletion date can be promised. Do not use
            Project SOR for identifiable student records.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Cookies and service providers</h2>
          <p className="mt-3 text-muted-foreground">
            Cloudflare may set a security cookie such as <code>__cf_bm</code> to protect the site; Cloudflare states that this cookie
            expires after 30 minutes of inactivity. Cloudflare hosts and protects the site, Lovable manages
            publishing, and Supabase supports the separate lab quota. If you use the MCP server through
            ChatGPT or another AI client, that client also processes the scenario under its own privacy terms.
            Some worked examples include a video. Nothing loads from YouTube until you select play. After that, YouTube
            receives your connection details under its own privacy terms.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Page and click counts</h2>
          <p className="mt-3 text-muted-foreground">
            This site and myproduct.life use PostHog, hosted in the United States, to see which pages help people. It records the pages
            you open, how long they stay open, the links and buttons you click, where you click, move the mouse, and
            scroll, the site that linked you here, and your general device, browser, language, and time zone. It does not set cookies,
            save anything in your browser, record your screen, or record what you type or the choices you make in the
            calculators. PostHog uses your IP address to make a scrambled visitor code, then removes the address before
            the visit is saved.
          </p>
          <p className="mt-3 text-muted-foreground">
            On Ask Ed, PostHog counts visits, scrolling, and how many questions are sent and answered. It never
            receives your question or Ed's answer. On Query Reg, it counts visits, scrolling, and how many questions are sent,
            never the question or the results. When you use the date box or the progress checker, it counts that you used
            it, never what you typed. These counts are off on the bulk calculator. They are also off if
            your browser sends a Do Not Track or Global Privacy Control signal.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Ask Ed</h2>
          <p className="mt-3 text-muted-foreground">
            When Ask Ed is enabled, your question and current conversation are sent to an outside AI
            service to generate a reply. That service is an independent company, not Anthropic, and it passes them
            on to a Claude model.
            Project SOR saves the questions you type, with the time, a topic label, the main result, whether
            it was a follow-up, and whether the calculator was used. It also saves general details: phone, tablet, or
            computer, the system and browser or app, your country, and the site that linked you here. If you rate an
            answer or leave a comment, that is saved with the question. This shows what people need help with. It does not
            save your name, IP address, or any visitor ID. Contact details and long numbers are removed when
            they are recognized, and a question blocked for private information is counted but its text is not saved.
            Saved questions are deleted from the site after one year, the next time a question is saved. The site owner also keeps a
            private spreadsheet of the same details to review and improve answers. Provider processing and retention
            are separate and follow that service's own terms. Project SOR cannot confirm how long it keeps them.
            Do not enter names, identifiers, dates of birth, or school names.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Query Reg</h2>
          <p className="mt-3 text-muted-foreground">
            Query Reg, on myproduct.life, saves the questions you type, with the time, how long the search took, and what kind of
            result it showed. If you say whether it helped or leave a comment, that is saved too. This shows
            which rules people look for and where the search falls short. It does not save your name, IP address, or
            any visitor ID. Contact details and long numbers are removed when they are recognized. If Query Reg
            declines a question because it seems to be about one person, the text is not saved. The site owner also
            keeps a private spreadsheet of these questions to improve the search. Do not enter names, identifiers,
            dates of birth, or school names.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-foreground">Your choices</h2>
          <p className="mt-3 text-muted-foreground">
            Use fictional or de-identified scenario facts. You can clear this site's local storage and cookies
            in your browser. For a privacy question or a request about information you sent to support, email
            <a className="ml-1 text-primary underline-offset-2 hover:underline" href="mailto:tirath@outlook.com">tirath@outlook.com</a>.
            I can address information in systems I control, but cannot erase records held independently by an AI
            client or infrastructure provider. See <Link to="/support" className="text-primary underline-offset-2 hover:underline">Support</Link> for contact details.
          </p>
        </section>
      </div>
    </main>
  );
}
