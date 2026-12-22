import { toast } from "sonner";
import { EdSlot } from "./EdSlot";

const link = "https://sor.myproduct.life/ask";
const subject = "Ask Ed about the new federal student loan limits";
const message =
  "Confused by the new federal student loan limits for taking fewer credits? Ask Ed. It's free and independent of the U.S. Department of Education.";

const sources = [
  ["The law", "What Congress decided."],
  ["The regulations", "The Department's binding rules."],
  ["The FSA Handbook", "How schools should apply them."],
  ["The ED FAQ", "The Department's answers to common questions."],
  ["The webinars", "Useful details, somewhere around minute 47."],
];
const readers = [
  [
    "Students and families",
    "Your loan is smaller, and you need to know why. See how your credits change the limit, then bring better questions to your aid office.",
  ],
  [
    "Financial aid offices",
    "You have a line at the door and a rule to check. Get a plain explanation, then check the source.",
  ],
  [
    "Presidents and CEOs",
    "Your next meeting is soon. Learn what changed, when it started, and which loans it affects.",
  ],
];

export function AskStory() {
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy the link");
    }
  }
  return (
    <>
      <section className="ed-story">
        <h2>The rules changed. Keeping up is hard.</h2>
        <div>
          <p>
            The One Big Beautiful Bill Act changed federal student loans. For enrollment periods
            beginning on or after July 1, 2026, taking fewer credits than full time can lower how
            much you may borrow for the year. It's called the reduced annual loan limit, or Schedule
            of Reductions.
          </p>
          <p>
            Students saw smaller loans. Aid offices had to explain why. In December 2026, schools at
            the federal aid training conference were still asking questions. If you're confused,
            you're in good company.
          </p>
        </div>
      </section>

      <section className="ed-bridge">
        <h2>Five places to look. One place to ask.</h2>
        <div className="ed-crossing">
          <div className="ed-pages" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="ed-deck">
            <EdSlot name="bridge" />
            <ul>
              {sources.map(([name, about]) => (
                <li key={name}>
                  <strong className="ed-spine">{name}</strong>
                  <span>{about}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="ed-sheet">One plain answer, with its source.</p>
        </div>
        <blockquote>
          <p>
            "I work from the published pages. Some questions are still open, even at the Department.
            When I don't have a solid answer, I'll point you to your aid office."
          </p>
          <cite>Ed</cite>
        </blockquote>
      </section>

      <section className="ed-how">
        <h2>How Ed answers</h2>
        <ol>
          <li>
            <h3>AI reads your question.</h3>
            <p>That is its only job.</p>
          </li>
          <li>
            <h3>A tested calculator does the math.</h3>
            <p>You get a planning estimate.</p>
          </li>
          <li>
            <h3>Rule answers are reviewed text.</h3>
            <p>They come from published sources, and most link to the ED FAQ or FSA Handbook.</p>
          </li>
        </ol>
        <p className="ed-limits">
          <strong>What Ed won't do.</strong> Ed covers reduced annual loan limits. He doesn't cover
          Pell, repayment, or forgiveness. He can't approve a loan or see your records. Your school
          sets the final amount.
        </p>
      </section>

      <section className="ed-readers">
        {readers.map(([name, about]) => (
          <div key={name}>
            <h2>{name}</h2>
            <p>{about}</p>
          </div>
        ))}
      </section>

      <section className="ed-share">
        <h2>Know someone stuck on this?</h2>
        <p>Send Ed to a student, a parent, a coworker, or the boss.</p>
        <div>
          <button type="button" onClick={copy}>
            Copy link
          </button>
          <a
            href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${message}\n\n${link}`)}`}
          >
            Email it
          </a>
          <a
            href={`https://teams.microsoft.com/share?href=${encodeURIComponent(link)}&msgText=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Share in Teams
          </a>
        </div>
      </section>
    </>
  );
}
