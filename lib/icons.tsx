import * as React from 'react';

type P = { size?: number };
const base = (size = 20) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export const MicIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);
export const MicOffIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M15 9.3V6a3 3 0 0 0-5.7-1.3M9 9v2a3 3 0 0 0 4.6 2.5M5 11a7 7 0 0 0 11.5 5.3M19 11a7 7 0 0 1-.6 2.8M12 18v3M3 3l18 18" />
  </svg>
);
export const CamIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <rect x="3" y="6" width="13" height="12" rx="3" />
    <path d="m16 10 5-3v10l-5-3" />
  </svg>
);
export const CamOffIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M16 16v-1l5 3V7l-5 3V9a3 3 0 0 0-3-3H8.5M3.6 6.9A3 3 0 0 0 3 9v6a3 3 0 0 0 3 3h7M3 3l18 18" />
  </svg>
);
export const WheelIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="2.2" />
    <path d="M12 14.2V21M9.9 11.3 3.4 9.6M14.1 11.3l6.5-1.7" />
  </svg>
);
export const LinkIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
    <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
  </svg>
);
export const ChatIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.1A8 8 0 1 1 20 12Z" />
  </svg>
);
export const PeopleIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.2A6.5 6.5 0 0 1 21.5 20" />
  </svg>
);
export const LeaveIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M3.5 14.5c4.7-4.6 12.3-4.6 17 0l-2.2 2.2a1 1 0 0 1-1.3.1l-2.3-1.6a1 1 0 0 1-.4-.8v-1.9a12 12 0 0 0-4.6 0v1.9a1 1 0 0 1-.4.8L7 16.8a1 1 0 0 1-1.3-.1Z" />
  </svg>
);
export const CloseIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const SendIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M4 12 20 4l-6 16-2.5-6.5Z" />
  </svg>
);
export const BrowserIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <rect x="3" y="4.5" width="18" height="15" rx="3" />
    <path d="M3 9h18M6.5 6.8h.01M9 6.8h.01" />
  </svg>
);
export const BrowserOffIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M7.5 4.5H18a3 3 0 0 1 3 3v9.5M19.4 19.4a3 3 0 0 1-1.4.1H6a3 3 0 0 1-3-3v-9a3 3 0 0 1 1.6-2.7M3 9h6M15 9h6M3 3l18 18" />
  </svg>
);
export const LayoutIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <rect x="3" y="4" width="12" height="16" rx="2.5" />
    <rect x="17.5" y="4" width="3.5" height="7" rx="1.5" />
    <rect x="17.5" y="13" width="3.5" height="7" rx="1.5" />
  </svg>
);
export const PinIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M9 4h6l-1 5 3 3v2H7v-2l3-3-1-5ZM12 14v6" />
  </svg>
);
export const MoreIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <circle cx="5" cy="12" r="1.2" />
    <circle cx="12" cy="12" r="1.2" />
    <circle cx="19" cy="12" r="1.2" />
  </svg>
);
