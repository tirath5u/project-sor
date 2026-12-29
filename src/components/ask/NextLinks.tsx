import { Link } from "@tanstack/react-router";
import { NEXT_LINKS, holdCredits, type Next } from "@/lib/ask/next-links";

/** One or two pages on this site that fit the answer above. */
export function NextLinks({ next }: { next: Next }) {
  const links = next.links.filter((id) => id in NEXT_LINKS);
  if (!links.length) return null;
  return (
    <nav className="ed-sharing ed-next" aria-label="Where to go next">
      <span aria-hidden="true">Next:</span>
      {links.map((id) => (
        <Link
          key={id}
          to={NEXT_LINKS[id].to}
          onClick={() => holdCredits(id === "sameCredits" ? next.credits : undefined)}
        >
          {NEXT_LINKS[id].label}
        </Link>
      ))}
    </nav>
  );
}
