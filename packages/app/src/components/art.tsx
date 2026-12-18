import type { BuddyId } from '../services/store';
import { HERO_ICONS, UI_ICONS, type UiIconName } from './iconData';

/** Buddy characters. Static, trusted SVG strings. */
export const BUDDIES: Record<BuddyId, { name: string; color: string; svg: (c: string) => string }> = {
  kami: {
    name: 'Kami',
    color: '#BFC275',
    svg: (c) =>
      `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M24 70 q-16 4 -12 -12 q4 -12 14 -5" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="58" rx="32" ry="28" fill="${c}"/><path d="M34 34 q14 -18 30 -2" fill="${c}"/><circle cx="64" cy="48" r="12" fill="#fff" stroke="#1B2547" stroke-width="3"/><circle cx="67" cy="48" r="5.5" fill="#1B2547"/><circle cx="44" cy="63" r="5" fill="#F09A7E"/><path d="M60 68 q10 8 20 -3" stroke="#1B2547" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>`,
  },
  pip: {
    name: 'Pip',
    color: '#F2A68E',
    svg: (c) =>
      `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M44 22 q-4 -12 8 -14 q-2 8 4 10" fill="#EFA94A"/><ellipse cx="48" cy="58" rx="28" ry="32" fill="${c}"/><ellipse cx="48" cy="70" rx="16" ry="17" fill="#FFD48A"/><path d="M24 56 q-10 18 6 26 q4 -14 -6 -26z" fill="#3B57A6"/><path d="M68 44 l18 6 q-6 10 -18 8z" fill="#EFA94A" stroke="#1B2547" stroke-width="2.5" stroke-linejoin="round"/><circle cx="56" cy="40" r="10" fill="#fff" stroke="#1B2547" stroke-width="3"/><circle cx="59" cy="40" r="4.5" fill="#1B2547"/></svg>`,
  },
  bubba: {
    name: 'Bubba',
    color: '#C9DAF0',
    svg: (c) =>
      `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M20 18 h60 a14 14 0 0 1 14 14 v34 a14 14 0 0 1 -14 14 h-38 l-16 14 v-14 h-6 a14 14 0 0 1 -14 -14 v-34 a14 14 0 0 1 14 -14z" fill="${c}" stroke="#1B2547" stroke-width="3"/><circle cx="38" cy="40" r="9" fill="#fff" stroke="#1B2547" stroke-width="3"/><circle cx="64" cy="40" r="9" fill="#fff" stroke="#1B2547" stroke-width="3"/><circle cx="40" cy="41" r="4" fill="#1B2547"/><circle cx="66" cy="41" r="4" fill="#1B2547"/><path d="M34 56 q17 18 34 0z" fill="#1B2547"/></svg>`,
  },
  dot: {
    name: 'Dot',
    color: '#3B57A6',
    svg: (c) =>
      `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8 C32 34 20 52 20 66 a30 30 0 0 0 60 0 C80 52 68 34 50 8z" fill="${c}"/><circle cx="41" cy="62" r="8" fill="#fff"/><circle cx="61" cy="62" r="8" fill="#fff"/><circle cx="42" cy="63" r="4" fill="#1B2547"/><circle cx="62" cy="63" r="4" fill="#1B2547"/><circle cx="34" cy="76" r="5" fill="#F09A7E"/><circle cx="68" cy="76" r="5" fill="#F09A7E"/><path d="M44 78 q7 7 14 0" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>`,
  },
};

export function Buddy({ id, className, size }: { id?: BuddyId; className?: string; size?: number }) {
  const b = BUDDIES[id ?? 'kami'] ?? BUDDIES.kami;
  return (
    <span
      className={className}
      style={size ? { width: size, height: size, display: 'block', flex: 'none' } : undefined}
      dangerouslySetInnerHTML={{ __html: b.svg(b.color) }}
    />
  );
}

const ICONS = {
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  cards: '<rect x="3" y="6" width="13" height="15" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v13"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  steps: '<path d="M3 18h4v-4h4v-4h4V6h6"/>',
  times: '<path d="M6 6l12 12M18 6L6 18"/>',
  plusminus: '<path d="M5 8h8M9 4v8M12 18h8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M19 6a8 8 0 0 1 0 12"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
} as const;
export type IconName = keyof typeof ICONS;

/** Old names used around the app, mapped onto the new two-tone interface icons. */
const TO_UI: Partial<Record<IconName, UiIconName>> = { back: 'Back', speaker: 'Hear it', book: 'Book', check: 'Done', clock: 'Time' };

export function Icon({ name, size = 24, className }: { name: IconName; size?: number; className?: string }) {
  const ui = TO_UI[name];
  if (ui) return <UiIcon name={ui} size={size} className={className} />;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}

/** Chunky two-tone interface icon: colour shape nudged behind a round line. */
export function UiIcon({ name, size = 24, className }: { name: UiIconName; size?: number; className?: string }) {
  const i = UI_ICONS[name];
  return (
    <svg
      className={`duo ${className ?? ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{
        __html: `<g class="duo-fill" fill="${i.c}" stroke="none" transform="translate(1 1)">${i.fill}</g><g stroke="currentColor" stroke-width="2.3">${i.line}</g>`,
      }}
    />
  );
}

/** Big activity, subject and reward icons (48 grid). */
export function HeroIcon({ name, size = 64, className }: { name: string; size?: number; className?: string }) {
  return (
    <svg
      className={`hero-ico ${className ?? ''}`}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: HERO_ICONS[name] ?? '' }}
    />
  );
}

export function StarIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2 6.1 20.4l1.3-6.5L2.5 9.3l6.6-.8z" fill="#F8CF7A" />
    </svg>
  );
}
