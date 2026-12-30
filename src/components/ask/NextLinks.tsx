import { Link } from "@tanstack/react-router";
import { NEXT_LINKS, holdCredits, type Next } from "@/lib/ask/next-links";

/** Keep the answer's tailored links, with a student estimate available after every answer. */
export function NextLinks({ next }: { next?: Next | undefined }) {
  const links = (next?.links ?? []).filter((id) => id in NEXT_LINKS);
  if (!links.some((id) => NEXT_LINKS[id].to === "/student")) links.unshift("estimate");
  return (
    <nav className="ed-sharing ed-next" aria-label="Where to go next">
      <span aria-hidden="true">Next:</span>
      {links.map((id) => (
        <Link
          key={id}
          to={NEXT_LINKS[id].to}
          onClick={() => holdCredits(id === "sameCredits" ? next?.credits : undefined)}
        >
          {NEXT_LINKS[id].label}
        </Link>
      ))}
    </nav>
  );
}
