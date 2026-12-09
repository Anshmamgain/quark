import * as React from 'react';

/**
 * The Quark mark: three colour charges (red, green, blue) bound inside one orbit.
 * Where all three overlap, they add up to white, the way a real quark trio is colour-neutral.
 */
export function QuarkLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <circle cx="32" cy="32" r="29" stroke="rgba(238,241,248,0.28)" strokeWidth="2" />
      <g style={{ mixBlendMode: 'screen' }}>
        <circle cx="32" cy="23" r="13" fill="#FF5A6E" opacity="0.92" />
        <circle cx="24.2" cy="36.5" r="13" fill="#3DDC97" opacity="0.92" />
        <circle cx="39.8" cy="36.5" r="13" fill="#5B8CFF" opacity="0.92" />
      </g>
    </svg>
  );
}
