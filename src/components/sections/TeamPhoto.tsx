"use client";

// =============================================================================
// TeamPhoto — the one team photograph.
//
// Shown on the About page, read from the `team_photo` row an admin uploads.
//
// Until a photo exists this keeps the drawn placeholder rather than collapsing
// the frame, so the band reads as intentionally unfinished rather than broken.
// =============================================================================

import { useEffect, useState } from "react";
import { ImageIcon } from "lucide-react";
import { supabase } from "@/lib/supabase";

const DEFAULT_CAPTION = "The founders on campus in Europe";

export default function TeamPhoto({
  aspect = "aspect-[4/3]",
  placeholderPrefix = "Team photo — ",
}: {
  /** Tailwind aspect class for this placement. */
  aspect?: string;
  placeholderPrefix?: string;
}) {
  const [photo, setPhoto] = useState<string | null>(null);
  const [caption, setCaption] = useState(DEFAULT_CAPTION);

  useEffect(() => {
    const t = setTimeout(() => {
      supabase
        .from("site_content")
        .select("key, text_value, image_url")
        .in("key", ["team_photo", "team_photo_caption"])
        .then(({ data }) => {
          if (!data) return;
          const url = data.find((r) => r.key === "team_photo")?.image_url;
          const cap = data.find((r) => r.key === "team_photo_caption")?.text_value;
          if (url) setPhoto(url);
          if (cap) setCaption(cap);
        });
    }, 0);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      className={`${aspect} overflow-hidden bg-[var(--color-placeholder)]`}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt={caption}
          className="h-full w-full object-cover"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center text-center text-muted">
          <ImageIcon className="h-10 w-10" strokeWidth={1.5} />
          <p className="mt-3 px-8 text-sm font-medium">
            {placeholderPrefix}
            {caption}
          </p>
        </div>
      )}
    </div>
  );
}
