import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

const stroke = (p: P) => ({
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...p,
});

const solid = (p: P) => ({
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "currentColor",
  "aria-hidden": true,
  ...p,
});

export const ArrowLeft = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M19 12H5" />
    <path d="m12 19-7-7 7-7" />
  </svg>
);

export const ArrowUp = (p: P) => (
  <svg {...stroke(p)}>
    <path d="m5 12 7-7 7 7" />
    <path d="M12 19V5" />
  </svg>
);

export const ChevronDown = (p: P) => (
  <svg {...stroke(p)}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export const X = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

export const Minus = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M5 12h14" />
  </svg>
);

export const Plus = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </svg>
);

export const Share = (p: P) => (
  <svg {...solid(p)}>
    <circle cx="18" cy="5" r="3.2" />
    <circle cx="6" cy="12" r="3.2" />
    <circle cx="18" cy="19" r="3.2" />
    <path d="m8.2 13.3 7.6 4.4M15.8 6.3l-7.6 4.4" stroke="currentColor" strokeWidth="2" fill="none" />
  </svg>
);

export const Heart = ({ filled, ...p }: P & { filled?: boolean }) => (
  <svg {...stroke(p)} fill={filled ? "currentColor" : "none"}>
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  </svg>
);

export const Calendar = (p: P) => (
  <svg {...solid(p)}>
    <path d="M7 2.5a1 1 0 0 1 1 1V5h8V3.5a1 1 0 1 1 2 0V5h.5A3.5 3.5 0 0 1 22 8.5v10a3.5 3.5 0 0 1-3.5 3.5h-13A3.5 3.5 0 0 1 2 18.5v-10A3.5 3.5 0 0 1 5.5 5H6V3.5a1 1 0 0 1 1-1Z" />
    <g fill="#fff">
      <rect x="5" y="10" width="3" height="2.4" rx=".6" />
      <rect x="10.5" y="10" width="3" height="2.4" rx=".6" />
      <rect x="16" y="10" width="3" height="2.4" rx=".6" />
      <rect x="5" y="14" width="3" height="2.4" rx=".6" />
      <rect x="10.5" y="14" width="3" height="2.4" rx=".6" />
      <rect x="16" y="14" width="3" height="2.4" rx=".6" />
      <rect x="5" y="18" width="3" height="1.8" rx=".6" />
      <rect x="10.5" y="18" width="3" height="1.8" rx=".6" />
    </g>
  </svg>
);

export const Pin = (p: P) => (
  <svg {...solid(p)}>
    <path d="M12 22s8-6.3 8-12a8 8 0 1 0-16 0c0 5.7 8 12 8 12Z" />
    <circle cx="12" cy="10" r="3" fill="#fff" />
  </svg>
);

export const Organizer = (p: P) => (
  <svg {...solid(p)}>
    <circle cx="12" cy="7" r="4.2" />
    <path d="M4 21v-1.5A5.5 5.5 0 0 1 9.5 14h5a5.5 5.5 0 0 1 5.5 5.5V21Z" />
    <path d="m12 14.5 1.4 2.2-1.4 3-1.4-3Z" fill="#fff" />
  </svg>
);

export const ClockFilled = (p: P) => (
  <svg {...solid(p)}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6.5V12l3.5 2" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
);

export const ClockOutline = (p: P) => (
  <svg {...stroke(p)}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6v6l4 2" />
  </svg>
);

export const AlertTriangle = (p: P) => (
  <svg {...stroke(p)}>
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </svg>
);

export const OctagonX = (p: P) => (
  <svg {...stroke(p)}>
    <polygon points="7.9 2 16.1 2 22 7.9 22 16.1 16.1 22 7.9 22 2 16.1 2 7.9" />
    <path d="m15 9-6 6" />
    <path d="m9 9 6 6" />
  </svg>
);

export const Cart = (p: P) => (
  <svg {...solid(p)}>
    <path d="M1.5 3a1 1 0 0 1 1-1h1.9a1 1 0 0 1 .97.76L5.9 5H21a1 1 0 0 1 .98 1.2l-1.6 7.5a2 2 0 0 1-1.96 1.6H8.2l.4 1.7h10.9a1 1 0 1 1 0 2H7.8a1 1 0 0 1-.97-.77L3.6 4H2.5a1 1 0 0 1-1-1Z" />
    <circle cx="9" cy="21" r="1.6" />
    <circle cx="18" cy="21" r="1.6" />
  </svg>
);

export const Tag = (p: P) => (
  <svg {...solid(p)}>
    <path d="M3 4a1 1 0 0 1 1-1h7.2a2 2 0 0 1 1.4.6l8.4 8.4a2 2 0 0 1 0 2.8l-6.2 6.2a2 2 0 0 1-2.8 0L3.6 12.6a2 2 0 0 1-.6-1.4Z" />
    <circle cx="8" cy="8" r="1.5" fill="#fff" />
  </svg>
);

export const Check = (p: P) => (
  <svg {...stroke(p)}>
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

export const Search = (p: P) => (
  <svg {...stroke(p)}>
    <circle cx="11" cy="11" r="7" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);
