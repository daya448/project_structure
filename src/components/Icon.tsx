import type { ReactElement, SVGProps } from 'react';

export type IconName =
  | 'back'
  | 'next'
  | 'again'
  | 'sound'
  | 'mute'
  | 'lock'
  | 'home'
  | 'check'
  | 'paper'
  | 'screen'
  | 'brush'
  | 'gallery'
  | 'sticker'
  | 'mail'
  | 'star'
  | 'skip'
  | 'camera'
  | 'eraser'
  | 'slow'
  | 'normal'
  | 'fast'
  | 'pencil'
  | 'undo';

const paths: Record<IconName, ReactElement> = {
  back: <path d="M15 5 8 12l7 7" />,
  next: <path d="m9 5 7 7-7 7" />,
  again: (
    <>
      <path d="M4 12a8 8 0 1 0 2.4-5.7" />
      <path d="M4 4v4.5h4.5" />
    </>
  ),
  sound: (
    <>
      <path d="M4 9v6h4l5 4V5L8 9H4Z" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9v6h4l5 4V5L8 9H4Z" />
      <path d="m17 9.5 5 5m0-5-5 5" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  home: <path d="M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4Z" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  paper: (
    <>
      <path d="M6 3.5h8.5L19 8v12.5H6Z" />
      <path d="M9 12h7M9 15.5h7" />
    </>
  ),
  screen: (
    <>
      <rect x="4.5" y="3.5" width="15" height="17" rx="2.5" />
      <path d="M8 15c2-4 4 0 6-3s2 0 2 0" />
    </>
  ),
  brush: (
    <>
      <path d="m14 4 6 6-8.5 8.5-6-6Z" />
      <path d="M5.5 12.5 3 21l8.5-2.5" />
    </>
  ),
  gallery: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m4 17 5-4.5 4 3.5 2.5-2 4.5 3.5" />
    </>
  ),
  sticker: (
    <>
      <path d="M20.5 12A8.5 8.5 0 1 1 12 3.5c0 4.7 3.8 8.5 8.5 8.5Z" />
      <path d="M12 3.5A8.5 8.5 0 0 0 20.5 12" />
    </>
  ),
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  star: <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9Z" />,
  skip: (
    <>
      <path d="m6 6 7 6-7 6" />
      <path d="M17 6v12" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4Z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  eraser: (
    <>
      <path d="m14 4.5 6 6-9 9H6l-2.5-2.5Z" />
      <path d="m9 9.5 6 6M11 19.5h9" />
    </>
  ),
  slow: <path d="m10 6 6 6-6 6" />,
  normal: <path d="m6 6 6 6-6 6m6-12 6 6-6 6" />,
  pencil: (
    <>
      <path d="M15.5 4.5 19.5 8.5 9 19H5v-4Z" />
      <path d="m13 7 4 4" />
    </>
  ),
  undo: <path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />,
  fast: <path d="m3 6 6 6-6 6m5-12 6 6-6 6m5-12 6 6-6 6" />,
};

export function Icon({ name, ...rest }: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {paths[name]}
    </svg>
  );
}

/** 0–3 stars. Earned stars are filled; empty ones are outlines, so it isn't colour-only. */
export function Stars({ count, max = 3, label = true }: { count: number; max?: number; label?: boolean }) {
  return (
    <span className="stars" role="img" aria-label={label ? `${count} of ${max} stars` : undefined}>
      {Array.from({ length: max }, (_, i) => (
        <Icon
          key={i}
          name="star"
          fill={i < count ? 'var(--sunflower)' : 'none'}
          stroke={i < count ? '#c9900f' : 'var(--ink-soft)'}
          strokeWidth={1.8}
        />
      ))}
    </span>
  );
}
