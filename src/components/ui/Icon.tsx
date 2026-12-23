import type { ReactNode } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ExternalLink,
  FileSearch,
} from "lucide-react";

const paths: Record<string, ReactNode> = {
  arrow: (
    <>
      <path d="M4 12h15m-6-6 6 6-6 6" />
    </>
  ),
  left: <path d="m15 5-7 7 7 7" />,
  right: <path d="m9 5 7 7-7 7" />,
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m16 16 4 4" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3" />
      <path d="M5 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2" />
    </>
  ),
  shield: (
    <>
      <path d="M12 22s7-3 7-9V5l-7-3-7 3v8c0 6 7 9 7 9Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  alert: (
    <>
      <path d="m10.3 4.6-8 13.4A1.3 1.3 0 0 0 3.4 20h17.2a1.3 1.3 0 0 0 1.1-2L13.7 4.6a2 2 0 0 0-3.4 0ZM12 9v4m0 3h.01" />
    </>
  ),
  files: (
    <>
      <path d="M6 16H4V3h10v3m-6 0h8l4 4v11H8V6Zm8 0v5h4m-9 3h6m-6 3h6" />
    </>
  ),
  flask: (
    <>
      <path d="M9 3h6m-5 0v7l-5.6 8.4A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.6-2.6L14 10V3M7 15h10" />
      <path d="M12 18h.01" />
    </>
  ),
  shoe: (
    <>
      <path d="M3 15V7h4l2 5 3 1 3-2 3 3 3 1v4H3v-4Zm0 1h18m-7-4 2 2" />
    </>
  ),
  rubber: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4.5" />
      <path d="m8 4 2 3m6-3-2 3m6 2-3 1m3 5-3-1m-1 6-2-3m-6 3 2-3m-6-2 3-1M4 9l3 1" />
    </>
  ),
  leather: (
    <path d="M9 3c1 2 5 2 6 0l4 2c-1 3 0 5 2 6v3c-3 0-4 3-3 6l-3 1c-1-3-5-3-6 0l-3-1c1-3 0-6-3-6v-3c2-1 3-3 2-6l4-2Z" />
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5" />
    </>
  ),
  pause: <path d="M9 5v14m6-14v14" />,
  play: <path d="m8 4 12 8-12 8V4Z" fill="currentColor" stroke="none" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  close: <path d="m5 5 14 14M19 5 5 19" />,
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8" cy="9" r="1.3" />
      <path d="m4 17 5-4 4 3 3-5 4 4" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <path d="M3 12h18" />
    </>
  ),
};

export default function Icon({
  name,
  size = 20,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const combined = `shrink-0 ${className}`.trim();

  if (name === "arrow-up-right") {
    return (
      <ArrowUpRight
        aria-hidden="true"
        size={size}
        strokeWidth={1.75}
        className={combined}
      />
    );
  }
  if (name === "chevron-left") {
    return (
      <ChevronLeft
        aria-hidden="true"
        size={size}
        strokeWidth={1.75}
        className={combined}
      />
    );
  }
  if (name === "check") {
    return (
      <Check
        aria-hidden="true"
        size={size}
        strokeWidth={2}
        className={combined}
      />
    );
  }
  if (name === "external-link") {
    return (
      <ExternalLink
        aria-hidden="true"
        size={size}
        strokeWidth={1.75}
        className={combined}
      />
    );
  }
  if (name === "file-search") {
    return (
      <FileSearch
        aria-hidden="true"
        size={size}
        strokeWidth={1.75}
        className={combined}
      />
    );
  }

  return (
    <svg
      aria-hidden="true"
      className={combined}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
