// Plain values only, so tests can check them without loading React Native.

const shared = {
  /** Fills behind white text (4.7:1). For text and icons on cards use primaryText. */
  primary: '#E11D48',
  primaryDark: '#E11D48',
  accent: '#FB7A3C',
  grad: ['#F43F5E', '#FB7A3C'] as const,
  mall: '#BE123C',
  // Dark enough for white tag text (5:1).
  preferred: '#C2410C',
  ship: '#0F766E',
  star: '#FACC15',
  success: '#15803D',
  /** Quiet fill behind white text: initials, spent buttons. */
  neutral: '#6E6E77',
  coin: '#F59E0B',
  /** Text and icons sitting on brand-colored or photo backgrounds. */
  onColor: '#FFFFFF',
};

export const light = {
  ...shared,
  // Brand colors as text and icons on bg, card, surface and their own soft fills.
  primaryText: '#CC1840',
  shipText: '#0F766E',
  successText: '#15803D',
  preferredText: '#C2410C',
  primarySoft: '#FFF1F3',
  bg: '#F4F4F5',
  card: '#FFFFFF',
  /** Inputs, chips and other fills that sit on a card. */
  surface: '#F4F4F5',
  /** Rows nested inside a card (order items, checkout lines). */
  subtle: '#FAFAFA',
  text: '#1F2328',
  muted: '#5F5F68',
  // Secondary meta text (locations, struck-through prices).
  faint: '#6E6E77',
  line: '#ECECEE',
  shipBg: '#E6F7F5',
  coinSoft: '#FFF7E6',
  coinText: '#B45309',
  overlay: 'rgba(0,0,0,0.45)',
};

export type Palette = typeof light;

export const dark: Palette = {
  ...shared,
  primaryText: '#FB7185',
  shipText: '#2DD4BF',
  successText: '#4ADE80',
  preferredText: '#FB923C',
  primarySoft: '#3B1820',
  bg: '#0E0E11',
  card: '#1A1A1F',
  surface: '#26262D',
  subtle: '#202026',
  text: '#F4F4F5',
  muted: '#A1A1AA',
  faint: '#94949F',
  line: '#2C2C33',
  shipBg: '#0F2E2B',
  coinSoft: '#2D2412',
  coinText: '#FBBF24',
  overlay: 'rgba(0,0,0,0.65)',
};
