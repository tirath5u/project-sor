import * as React from "react";
import { Copy, Mail, Share2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  OFFICE_SHARE_SUBJECT,
  OFFICE_SHARE_TEXT,
  buildOfficeMailto,
  buildOfficeShareUrl,
  buildTeamsShareUrl,
} from "@/lib/share/officeShare";

const itemClass =
  "flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-foreground hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

export function ShareWithOffice({ className }: { className?: string }) {
  const [link, setLink] = React.useState("");
  const [canNativeShare, setCanNativeShare] = React.useState(false);

  const refresh = () => {
    setLink(buildOfficeShareUrl(window.location.origin, window.location.pathname));
    setCanNativeShare(typeof navigator.share === "function");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy the link");
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: OFFICE_SHARE_SUBJECT, text: OFFICE_SHARE_TEXT, url: link });
    } catch {
      /* user cancelled */
    }
  };

  return (
    <Popover onOpenChange={(open) => open && refresh()}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className={className} aria-label="Share with your office">
          <Share2 className="h-4 w-4" aria-hidden="true" /> Share with your office
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-60 p-1.5" align="start" aria-label="Share options">
        <button type="button" className={itemClass} onClick={copy} aria-label="Copy link to this page">
          <Copy className="h-4 w-4" aria-hidden="true" /> Copy link
        </button>
        <a className={itemClass} href={link ? buildOfficeMailto(link) : undefined} aria-label="Email a colleague">
          <Mail className="h-4 w-4" aria-hidden="true" /> Email a colleague
        </a>
        <a
          className={itemClass}
          href={link ? buildTeamsShareUrl(link) : undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share in Microsoft Teams (opens in a new tab)"
        >
          <Users className="h-4 w-4" aria-hidden="true" /> Share in Teams
        </a>
        {canNativeShare ? (
          <button type="button" className={itemClass} onClick={nativeShare} aria-label="Share using your device">
            <Share2 className="h-4 w-4" aria-hidden="true" /> Share...
          </button>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
