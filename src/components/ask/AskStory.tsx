import { Link } from "@tanstack/react-router";
import { EdSlot } from "./EdSlot";
import { ShareRow } from "./ShareRow";

const sources = [
  ["The law", "What Congress decided."],
  ["The eCFR", "The federal regulations, kept current."],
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
  return (
    <>
      <section className="ed-story">
        <h2>
          The rules keep changing. <span className="ed-line">Keeping up is hard.</span>
        </h2>
        <div>
          <p>
            The One Big Beautiful Bill Act changed federal student loans. For enrollment periods
            beginning on or after July 1, 2026, taking fewer credits than full time can lower how
            much a student may borrow for the year. That is the Reduced Annual Loan Limit,
            previously called Schedule of Reductions (SOR).
          </p>
          <p>
            Schools want to give students clear answers, train new staff, and move quickly. Students
            want to know what changed for them. If you're confused, not sure, or catching up, this
            is the place. Ed brings the reduced loan limit rules together, so you can just ask.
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
            "The rules live in five different places, so I gathered them. I dig into the published
            sources, compare them, and point out where they disagree. Then I use AI to understand
            your question, and I answer from what I've gathered. If I don't have a solid answer,
            I'll tell you."
          </p>
          <cite>Ed</cite>
        </blockquote>
      </section>

      <section className="ed-how">
        <div className="ed-how-title">
          <img src="/ed/ed-head.webp" alt="Ed the hedgehog" width={256} height={256} loading="lazy" />
          <h2>How Ed answers</h2>
        </div>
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
          <strong>What Ed covers.</strong> Ask Ed is an independent financial aid tool focused on
          the Reduced Annual Loan Limit (Schedule of Reductions). It is not the U.S. Department of
          Education (ED). Your financial aid office makes the final decision.
        </p>
        <p className="ed-limits">
          Read the guides:{" "}
          <Link to="/guides/federal-student-loan-limits-2026-27" className="underline underline-offset-2">federal student loan limits for 2026-27</Link>{" "}
          and{" "}
          <Link to="/guides/schedule-of-reductions-calculator-2026-27" className="underline underline-offset-2">Schedule of Reductions (SOR) calculator for 2026-27</Link>.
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
        <ShareRow label="Share Ask Ed:" />
      </section>
    </>
  );
}
