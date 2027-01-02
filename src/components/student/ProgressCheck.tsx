import * as React from "react";
import { Input } from "@/components/ui/input";
import { countTool } from "@/lib/analytics/siteAnalytics";
import { checkProgress } from "@/lib/progressCheck";

const num = (s: string) => (s.trim() === "" ? NaN : Number(s));

function Field({
  id,
  label,
  value,
  set,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  set: (v: string) => void;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block font-semibold leading-6">
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="text-sm leading-5 text-muted-foreground">
          {hint}
        </p>
      ) : null}
      <Input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => set(e.target.value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-2 h-12 max-w-[180px] border-[#7c8698] text-base md:text-base"
      />
    </div>
  );
}

/** Transcript numbers in, both progress checks out. Nothing is saved or sent. */
export function ProgressCheck() {
  const [tried, setTried] = React.useState("");
  const [passed, setPassed] = React.useState("");
  const [gpa, setGpa] = React.useState("");
  const [neededPace, setNeededPace] = React.useState("67");
  const [neededGpa, setNeededGpa] = React.useState("2.0");
  const filled = tried.trim() !== "" && passed.trim() !== "";
  const r = filled
    ? checkProgress({
        tried: num(tried),
        passed: num(passed),
        neededPace: num(neededPace),
        gpa: gpa.trim() === "" ? null : num(gpa),
        neededGpa: num(neededGpa),
      })
    : null;
  const answered = r !== null;
  React.useEffect(() => {
    if (answered) countTool("progress_check");
  }, [answered]);
  const below = r && (r.paceStatus === "below" || r.gpaStatus === "below");
  return (
    <section
      className="min-w-0 rounded-lg border border-[#7c8698] p-5 sm:p-6"
      aria-labelledby="check-progress"
    >
      <h2 id="check-progress" className="font-display text-xl font-semibold">
        Check your own numbers
      </h2>
      <p className="mt-2 leading-7">Use the totals on your transcript, for all terms.</p>
      <div className="mt-5 grid items-end gap-5 sm:grid-cols-3">
        <Field
          id="pc-tried"
          label="Credits tried"
          hint="Include F and W classes"
          value={tried}
          set={setTried}
        />
        <Field id="pc-passed" label="Credits passed" value={passed} set={setPassed} />
        <Field id="pc-gpa" label="Your GPA" hint="Optional" value={gpa} set={setGpa} />
      </div>
      <fieldset className="mt-6">
        <legend className="leading-7">
          What your school requires. 67% and 2.0 are only examples, so use the numbers in its
          satisfactory academic progress policy. Some schools ask for less in your first year.
        </legend>
        <div className="mt-3 grid items-end gap-5 sm:grid-cols-3">
          <Field id="pc-need-pace" label="Pace needed (%)" value={neededPace} set={setNeededPace} />
          <Field id="pc-need-gpa" label="GPA needed" value={neededGpa} set={setNeededGpa} />
        </div>
      </fieldset>
      <div aria-live="polite">
        {filled && !r ? (
          <p className="mt-6 leading-7">
            Check the numbers. Credits passed can't be more than credits tried.
          </p>
        ) : null}
        {r ? (
          <div className="mt-6 border-t border-border pt-5">
            <p className="text-xl font-semibold leading-8">
              {below
                ? "You're below the standard you entered."
                : r.paceStatus === "close"
                  ? "Your pace is too close to call."
                  : r.gpaStatus
                    ? "You meet both standards you entered."
                    : "You meet the pace you entered."}
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-7">
              <li>
                Pace: {r.pace}% of your credits passed. You entered {num(neededPace)}%.
                {r.paceStatus === "close" ? " Ask your school how it rounds." : null}
              </li>
              {r.gpaStatus ? (
                <li>
                  GPA: {gpa.trim()} is {r.gpaStatus === "below" ? "below" : "at or above"}{" "}
                  {neededGpa.trim()}.
                </li>
              ) : (
                <li>GPA: not checked. Your school checks it too.</li>
              )}
              {r.creditsToCatchUp > 0 ? (
                <li>
                  To reach that pace, you'd need to pass your next {r.creditsToCatchUp} credits
                  without failing or withdrawing from any.
                </li>
              ) : null}
            </ul>
            {below ? (
              <p className="mt-3 leading-7">
                Being below doesn't always stop your aid right away. Some schools give a one-term
                warning and keep paying. Others stop aid until you win an appeal or meet the
                standard again.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
      <p className="mt-5 text-sm leading-6 text-muted-foreground">
        Worried about a class you might fail? Add its credits to "Credits tried" only. This is for
        programs that use credits and terms. Your school also limits the total time you can take,
        and its records decide. Your numbers stay on this page.
      </p>
    </section>
  );
}
