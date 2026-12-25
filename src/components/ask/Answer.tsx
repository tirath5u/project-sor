// Education Department and MyProduct links become clickable with destination-specific labels.
function withLinks(text: string) {
  return text.split(/(https:\/\/(?:fsapartners\.ed\.gov|myproduct\.life)\/\S+)/).map((part, i) =>
    i % 2 ? (
      <a key={i} href={part} target="_blank" rel="noreferrer">
        {part === "https://myproduct.life/query-reg"
          ? "Open Query Reg"
          : part.startsWith("https://myproduct.life/")
            ? part
            : part.endsWith(".pdf") ? "Open the ED FAQ" : "Open the FSA Handbook chapter"}
      </a>
    ) : (
      part
    ),
  );
}

/** Shows an answer exactly as written, with the limit and amounts by term easier to scan. */
export function Answer({ text }: { text: string }) {
  return (
    <div className="ed-answer">
      {text.split("\n\n").map((block, i) => {
        const lines = block.split("\n");
        const first = lines.findIndex((line) => line.startsWith("- "));
        if (first >= 0 && lines.slice(first).every((line) => line.startsWith("- "))) {
          return (
            <div key={i}>
              {first > 0 && <p>{withLinks(lines.slice(0, first).join("\n"))}</p>}
              <ul>
                {lines.slice(first).map((line, j) => {
                  const row = /^- ([^:]+): (\$.*)$/.exec(line);
                  return row ? (
                    <li key={j} className="ed-row">
                      <span>{row[1]}</span>
                      <span>{row[2]}</span>
                    </li>
                  ) : (
                    <li key={j}>{withLinks(line.slice(2))}</li>
                  );
                })}
              </ul>
            </div>
          );
        }
        return (
          <p key={i} className={block.startsWith("Estimated limit") ? "ed-limit" : undefined}>
            {withLinks(block)}
          </p>
        );
      })}
    </div>
  );
}
