import { describe, expect, it } from 'vitest';
import { dark, light } from './palette';

const channel = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// WCAG AA for normal text. The brand gradient (C.grad) is not checked: white on it is below this.
const AA = 4.5;

describe.each([
  ['light', light],
  ['dark', dark],
] as const)('%s palette', (_name, p) => {
  it.each(['text', 'muted', 'faint', 'primaryText', 'shipText', 'successText', 'preferredText', 'coinText'] as const)('%s is readable on every page and card fill', (key) => {
    for (const bg of ['bg', 'card', 'surface', 'subtle'] as const) {
      expect(contrast(p[key], p[bg]), `${key} on ${bg}`).toBeGreaterThanOrEqual(AA);
    }
  });

  it('brand text is readable on its own soft fill', () => {
    expect(contrast(p.primaryText, p.primarySoft)).toBeGreaterThanOrEqual(AA);
    expect(contrast(p.shipText, p.shipBg)).toBeGreaterThanOrEqual(AA);
    expect(contrast(p.coinText, p.coinSoft)).toBeGreaterThanOrEqual(AA);
    expect(contrast(p.muted, p.primarySoft)).toBeGreaterThanOrEqual(AA);
    expect(contrast(p.muted, p.shipBg)).toBeGreaterThanOrEqual(AA);
  });

  it.each(['primary', 'mall', 'preferred', 'ship', 'success', 'neutral'] as const)('white is readable on a %s fill', (key) => {
    expect(contrast(p.onColor, p[key])).toBeGreaterThanOrEqual(AA);
  });
});
