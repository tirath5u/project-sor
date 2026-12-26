import * as React from "react";
import { Play } from "lucide-react";
import type { ExampleVideo } from "@/lib/examples/examples";

/** Nothing loads from YouTube until the visitor presses play. */
export function VideoPlayer({ video, title }: { video: ExampleVideo; title: string }) {
  const [playing, setPlaying] = React.useState(false);
  return (
    <div className="aspect-video overflow-hidden rounded-lg border border-border bg-muted">
      {playing ? (
        <iframe
          className="h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&cc_load_policy=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="flex h-full w-full flex-col items-center justify-center gap-3 text-sm hover:text-primary"
        >
          <Play className="h-10 w-10" aria-hidden="true" />
          <span className="font-medium">Watch the video</span>
          <span className="text-xs text-muted-foreground">
            Plays from YouTube when you select it
          </span>
        </button>
      )}
    </div>
  );
}
