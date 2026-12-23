import * as React from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { SOR } from "./nav";

/** Moves inside this site without a reload. Every other address is a normal link. */
export function NavLink({ href, children, ...rest }: { href: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const path = href.startsWith(SOR) ? href.slice(SOR.length) || "/" : null;
  const here = useRouterState({ select: (s) => s.location.pathname });
  const current = path === here ? ("page" as const) : undefined;
  if (!path) return <a href={href} {...rest}>{children}</a>;
  // The bulk page needs a full load, because its file-privacy header is only sent then.
  return <Link to={path as "/"} reloadDocument={path === "/bulk"} aria-current={current} {...rest}>{children}</Link>;
}
