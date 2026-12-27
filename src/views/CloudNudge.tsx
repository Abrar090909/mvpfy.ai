import { useState } from 'react';
import { CloudNudgePlace, cloudCallUrl, dismissCloudNudge } from '../lib/cloudNudge';

interface Props {
  place: Exclude<CloudNudgePlace, 'settings'>;
  /** One sentence: why Cloud would help right here. */
  children: React.ReactNode;
  openExternal: (url: string) => void;
}

/**
 * A quiet strip suggesting mvpfy Cloud (see lib/cloudNudge). Only a link to
 * book a call, opened in the browser; "Not now" hides it here for good.
 */
export default function CloudNudge({ place, children, openExternal }: Props) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <div
      role="note"
      className="mb-5 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface px-4 py-2.5"
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-dot-idle" />
      <p className="min-w-0 flex-1 text-[13px] text-body">{children}</p>
      <button
        onClick={() => openExternal(cloudCallUrl(place))}
        className="btn-secondary h-[30px] shrink-0 px-3 text-xs"
      >
        Book a call
      </button>
      <button
        onClick={() => {
          dismissCloudNudge(place);
          setHidden(true);
        }}
        className="btn-ghost h-[30px] shrink-0 px-2 text-xs text-muted"
      >
        Not now
      </button>
    </div>
  );
}
