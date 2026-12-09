import * as React from 'react';

/**
 * The Quark mark: three colour charges bound inside one orbit.
 * The charges are anshmamgain.com's brand dots: red, green and blue.
 */
export function QuarkLogo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" style={{ display: 'block' }}>
      <circle cx="32" cy="32" r="29.5" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2" />
      <g style={{ mixBlendMode: 'multiply' }}>
        <circle cx="32" cy="23.5" r="12.5" fill="#FF1A2E" opacity="0.9" />
        <circle cx="24.5" cy="36.5" r="12.5" fill="#047A3F" opacity="0.85" />
        <circle cx="39.5" cy="36.5" r="12.5" fill="#007AFF" opacity="0.85" />
      </g>
    </svg>
  );
}
