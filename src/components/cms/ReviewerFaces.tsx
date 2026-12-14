"use client";

import { User } from "lucide-react";
import { useState } from "react";

export type Reviewer = { name: string; photoUrl: string };

// The newest Google reviewers, as Google gives them. Without a photo: the initial. Without reviewers: neutral figures.
// No stock or invented faces.
export function ReviewerFaces({ reviewers, className, iconSize }: { reviewers?: Reviewer[]; className: string; iconSize: number }) {
  const [broken, setBroken] = useState<string[]>([]);
  const list = (reviewers ?? []).slice(0, 3);
  const faces: (Reviewer | null)[] = list.length ? list : [null, null, null];
  return (
    <span className={className}>
      {faces.map((r, i) => (
        <span key={i} title={r?.name || undefined}>
          {r?.photoUrl && !broken.includes(r.photoUrl) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.photoUrl} alt={r.name} width={52} height={52} referrerPolicy="no-referrer" decoding="async" onError={() => setBroken((b) => [...b, r.photoUrl])} />
          ) : r?.name ? (
            <b aria-label={r.name}>{[...r.name][0].toUpperCase()}</b>
          ) : (
            <User size={iconSize} aria-hidden />
          )}
        </span>
      ))}
    </span>
  );
}
