import { ShareWithOffice } from "@/components/site/ShareWithOffice";
import { FOOTER, HUB } from "./nav";
import { NavLink } from "./NavLink";

export function SiteFooter() {
  return (
    <footer className="site-footer mt-16">
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <a href={`${HUB}/`} className="text-lg font-extrabold tracking-tight">myproduct.life</a>
            <p className="mt-2 max-w-[34ch] text-[15px] leading-6">Free tools for federal student aid rules and loan limits.</p>
            <div className="mt-4 text-foreground"><ShareWithOffice /></div>
          </div>
          {FOOTER.map((group) => (
            <div key={group.heading}>
              <h2 className="text-base font-bold">{group.heading}</h2>
              <ul className="mt-2">
                {group.links.map((link) => (
                  <li key={link.href}><NavLink href={link.href} className="inline-flex min-h-8 items-center py-1 text-[15px] leading-5 underline-offset-4 hover:underline">{link.label}</NavLink></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 border-t border-current/25 pt-6 text-sm leading-6">
          <p className="max-w-[80ch]">
            Independent project. Not affiliated with or endorsed by the U.S. Department of Education. Results are
            estimates, not awards. Your school makes the final decision.
          </p>
          <p className="mt-2 flex flex-wrap gap-x-5">
            <NavLink href="https://sor.myproduct.life/privacy" className="underline underline-offset-4">Privacy</NavLink>
            <NavLink href="https://sor.myproduct.life/terms" className="underline underline-offset-4">Terms</NavLink>
            <span>Built by Tirath Chhatriwala</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
