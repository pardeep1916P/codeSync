import React from 'react';

interface IconProps {
  className?: string;
}

// Repo visibility icons: thin line art with a soft tinted fill. Pass a `statusColor` so they stay readable on light themes.
const repoIconProps = {
  role: 'img' as const,
  className: 'w-3.5 h-3.5 shrink-0',
  fill: 'none',
  viewBox: '0 0 24 24',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export const PrivateIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg {...repoIconProps} aria-label="Private" stroke={color}>
    <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" fill={color} fillOpacity={0.15} />
    <path d="M12 14.5v2" />
  </svg>
);

export const PublicIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg {...repoIconProps} aria-label="Public" stroke={color}>
    <circle cx="12" cy="12" r="9" fill={color} fillOpacity={0.15} />
    <ellipse cx="12" cy="12" rx="4" ry="9" />
    <path d="M3.5 9h17M3.5 15h17" />
  </svg>
);

export const GitHubIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg aria-hidden="true" className={`fill-current ${className}`} viewBox="0 0 24 24">
    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg aria-hidden="true" className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

export const ChevronIcon: React.FC<{ isOpen: boolean }> = ({ isOpen }) => (
  <svg
    aria-hidden="true"
    className="fill-current h-4 w-4 shrink-0 opacity-70 transition-transform duration-150"
    style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}
    viewBox="0 0 20 20"
  >
    <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
  </svg>
);

export const SpinnerIcon: React.FC<IconProps> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg aria-hidden="true" className={`animate-spin shrink-0 ${className}`} fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
  </svg>
);
