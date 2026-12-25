import { RefObject, useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';

// react-native-web ignores accessibilityState, accessibilityValue and accessibilityHint,
// so state is always given as aria-* props. React Native understands those too.

/** Props for a title. Level 1 names the screen, 2 a section or dialog. */
export function heading(level: 1 | 2 | 3 = 2) {
  return { accessibilityRole: 'header' as const, 'aria-level': level };
}

/** Props for a bar that shows how far along something is, from 0 to 1. */
export function progress(label: string, value: number) {
  return {
    accessibilityRole: 'progressbar' as const,
    accessibilityLabel: label,
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': Math.round(Math.max(0, Math.min(1, value)) * 100),
  };
}

type WebKeyEvent = { key: string; preventDefault: () => void; currentTarget: { click: () => void } };

// Pressable on the web only answers Space for buttons; radios and checkboxes need it too.
const spaceToPress: object =
  Platform.OS === 'web'
    ? {
        onKeyDown: (e: WebKeyEvent) => {
          if (e.key !== ' ') return;
          e.preventDefault();
          e.currentTarget.click();
        },
      }
    : {};

/** Props for a Pressable that is one of several options: `radio` for pick-one, `checkbox` for any number. */
export function choice(kind: 'radio' | 'checkbox', on: boolean) {
  return { accessibilityRole: kind, 'aria-checked': on, ...spaceToPress };
}

/**
 * Keyboard behavior of a modal dialog on the web: focus moves in when it opens, Tab stays
 * inside, Escape closes it, and focus returns to where it was. Phones handle this natively.
 */
export function useDialogFocus(ref: RefObject<View | null>, onClose: () => void) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const root = ref.current as unknown as HTMLElement | null;
    if (!root) return;
    const before = document.activeElement as HTMLElement | null;
    root.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const stops = [...root.querySelectorAll<HTMLElement>('button, a[href], input, textarea, [tabindex]')].filter(
        (el) => el.tabIndex >= 0 && !el.hasAttribute('disabled') && el.getClientRects().length > 0,
      );
      if (!stops.length) return;
      const first = stops[0];
      const last = stops[stops.length - 1];
      const at = document.activeElement;
      if (e.shiftKey ? at === first || at === root || !root.contains(at) : at === last || !root.contains(at)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      before?.focus({ preventScroll: true });
    };
  }, [ref]);
}
