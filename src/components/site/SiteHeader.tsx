import * as React from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { HUB, NAV } from "./nav";
import { NavLink } from "./NavLink";

const ring = "outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary";
const top = `inline-flex min-h-9 items-center gap-1 rounded-md px-3 text-[15px] font-medium hover:bg-muted aria-[current=page]:font-bold aria-[current=page]:text-primary ${ring}`;

/** The same header on both sites. The name always goes to myproduct.life. */
export function SiteHeader({ quickLinks = true }: { quickLinks?: boolean }) {
  const [open, setOpen] = React.useState<string | null>(null);
  const [mobile, setMobile] = React.useState(false);
  const nav = React.useRef<HTMLElement>(null);
  const menuButton = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!open && !mobile) return;
    const outside = (e: PointerEvent) => { if (!nav.current?.contains(e.target as Node)) setOpen(null); };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (open) nav.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus();
      else menuButton.current?.focus();
      setOpen(null);
      setMobile(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open, mobile]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <a href="#content" className="skip-link">Skip to content</a>
      <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-2 sm:px-6">
        <a href={`${HUB}/`} className={`inline-flex min-h-9 items-center rounded-md text-base font-extrabold tracking-tight ${ring}`}>
          <span>myproduct<span className="text-primary">.life</span></span>
        </a>
        <nav ref={nav} aria-label="Main" className="ml-4 hidden items-center gap-0.5 lg:flex">
          {NAV.map((entry) => "href" in entry ? (
            <NavLink key={entry.label} href={entry.href} className={top}>{entry.label}</NavLink>
          ) : (
            <div key={entry.label} className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen((o) => o === entry.label ? null : o); }}>
              <button type="button" aria-expanded={open === entry.label} aria-controls={`menu-${entry.label.replaceAll(" ", "-")}`}
                onClick={() => setOpen(open === entry.label ? null : entry.label)} className={`${top} ${open === entry.label ? "bg-muted" : ""}`}>
                {entry.label}
                <ChevronDown aria-hidden="true" className={`h-4 w-4 transition-transform duration-150 motion-reduce:transition-none ${open === entry.label ? "rotate-180" : ""}`} />
              </button>
              <div id={`menu-${entry.label.replaceAll(" ", "-")}`} hidden={open !== entry.label}
                className="absolute left-0 top-full mt-2 rounded-md border border-border bg-popover p-3 text-popover-foreground shadow-lg">
                <div className="flex gap-3">
                  {entry.sections.map((section, i) => (
                    <div key={i} className={entry.sections.length > 1 ? "w-60 xl:w-72" : "w-72"}>
                      {section.heading ? <p className="px-3 pb-1 pt-1 text-sm font-bold">{section.heading}</p> : null}
                      <ul>
                        {section.items.map((item) => (
                          <li key={item.href}>
                            <NavLink href={item.href} onClick={() => setOpen(null)} className={`block rounded-md px-3 py-2 hover:bg-muted aria-[current=page]:bg-muted ${ring}`}>
                              <span className="block text-[15px] font-semibold">{item.label}</span>
                              <span className="block text-sm leading-5 text-muted-foreground">{item.blurb}</span>
                            </NavLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </nav>
        <button ref={menuButton} type="button" aria-expanded={mobile} aria-controls="phone-menu" onClick={() => setMobile((v) => !v)}
          className={`ml-auto inline-flex min-h-9 items-center gap-2 rounded-md border border-current/40 px-3 text-[15px] font-semibold lg:hidden ${ring}`}>
          {mobile ? <X aria-hidden="true" className="h-4 w-4" /> : <Menu aria-hidden="true" className="h-4 w-4" />}
          {mobile ? "Close" : "Menu"}
        </button>
      </div>
      {quickLinks && !mobile ? (
        <nav aria-label="Main tools" className="flex border-t border-border lg:hidden">
          {[NAV[0], NAV[1], { label: "Calculators", href: "https://sor.myproduct.life/" }].map((entry) => entry && "href" in entry ? (
            <NavLink key={entry.label} href={entry.href} className={`flex min-h-11 flex-1 items-center justify-center text-[15px] font-semibold aria-[current=page]:text-primary aria-[current=page]:underline underline-offset-8 decoration-2 ${ring}`}>{entry.label}</NavLink>
          ) : null)}
        </nav>
      ) : null}
      <nav id="phone-menu" aria-label="All pages" hidden={!mobile} className="max-h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-contain border-t border-border bg-background px-4 pb-8 pt-2 sm:px-6 lg:hidden">
        {NAV.map((entry) => "href" in entry ? (
          <NavLink key={entry.label} href={entry.href} onClick={() => setMobile(false)} className={`flex min-h-12 items-center border-b border-border text-lg font-bold ${ring}`}>{entry.label}</NavLink>
        ) : (
          <div key={entry.label} className="border-b border-border py-3">
            <p className="text-lg font-bold">{entry.label}</p>
            {entry.sections.map((section, i) => (
              <div key={i}>
                {section.heading ? <p className="mt-2 text-sm text-muted-foreground">{section.heading}</p> : null}
                <ul>
                  {section.items.map((item) => (
                    <li key={item.href}><NavLink href={item.href} onClick={() => setMobile(false)} className={`flex min-h-11 items-center text-base ${ring}`}>{item.label}</NavLink></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ))}
      </nav>
    </header>
  );
}
