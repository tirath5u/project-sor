import * as React from "react";
import { useLoaderData, useLocation, useRouter } from "@tanstack/react-router";
import { Calculator, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getGateStatus, unlockSite } from "@/lib/gate.functions";
import { isPublicPath } from "@/lib/site/publicPaths";

const LINKEDIN_URL = "https://www.linkedin.com/in/tirath-c-7228b814/";

export function AccessGate({ children }: { children: React.ReactNode }) {
  const pathname = useLocation({ select: (location) => location.pathname });
  if (isPublicPath(pathname)) return <>{children}</>;

  // Never carry an earlier route's session decision into a new staff page.
  return <StaffGate key={pathname}>{children}</StaffGate>;
}

function StaffGate({ children }: { children: React.ReactNode }) {
  // Decided on the server by the root loader. It is missing only when the
  // gate is mounted without that loader, and then nothing gated is rendered
  // until the server has answered.
  const serverStatus: { unlocked: boolean } | undefined = useLoaderData({ from: "__root__" });
  const router = useRouter();
  const [unlocked, setUnlocked] = React.useState<boolean | null>(
    serverStatus ? serverStatus.unlocked : null,
  );
  const [pw, setPw] = React.useState("");
  const [error, setError] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    // The unlocked flag lives in an encrypted httpOnly cookie; only the server
    // can tell us whether this visitor is unlocked.
    getGateStatus()
      .then((status) => {
        if (!cancelled) setUnlocked(status.unlocked);
      })
      .catch(() => {
        if (!cancelled) setUnlocked(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (unlocked === null) {
    return <main role="status" className="p-6 text-center">Checking access...</main>;
  }
  if (unlocked) {
    return <>{children}</>;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      // Password is verified server-side; it never ships in the client bundle.
      const { ok } = await unlockSite({ data: { password: pw } });
      if (ok) {
        setUnlocked(true);
        setError(false);
        // Refresh the server's decision so other staff pages open unlocked.
        void router.invalidate();
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center px-4"
      style={{ background: "var(--gradient-subtle)" }}
    >
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-7 shadow-lg">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Calculator className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-semibold leading-tight text-foreground">
              SOR Calculator
            </h1>
            <p className="text-[11px] text-muted-foreground">
              Schedule of Reductions · OBBBA 2026–27
            </p>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="access-pw" className="text-xs font-medium text-foreground">
              Access password
            </Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="access-pw"
                type="password"
                autoFocus
                autoComplete="current-password"
                value={pw}
                onChange={(e) => {
                  setPw(e.target.value);
                  if (error) setError(false);
                }}
                className="pl-9"
                placeholder="Enter password"
              />
            </div>
            {error ? <p className="text-[11px] text-destructive">Incorrect password.</p> : null}
          </div>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Checking..." : "Unlock"}
          </Button>
        </form>
        <div className="mt-6 border-t border-border/60 pt-4 text-center">
          <p className="text-[11px] italic text-muted-foreground">
            built by{" "}
            <a
              href={LINKEDIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-credit-maroon underline-offset-2 hover:underline"
            >
              tirath chhatriwala
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
