/** Quark is served under anshmamgain.com/quark, so every fetch needs this prefix. */
export const BASE = '/quark';

/** The three colour charges, taken from anshmamgain.com's brand dots. Each person wears one. */
export const CHARGES = ['#FF1A2E', '#047A3F', '#007AFF'] as const;

export type Layout = 'auto' | 'tiled' | 'spotlight' | 'sidebar';
