/**
 * Typography scale aligned with Android core/designsystem Typography.kt.
 * Material 3 type scale: display, headline, title, body, label.
 * Sizes in rem (base 16px); line-height in rem; letter-spacing in em.
 */

import type { CSSProperties } from 'react';

export interface TextStyle {
  fontWeight: 400 | 500 | 700;
  fontSize: string;
  lineHeight: string;
  letterSpacing?: string;
  fontFamily?: string;
}

/** Font weights matching Compose FontWeight */
const W400 = 400;
const W500 = 500;
const W700 = 700;

/** Typography scale (Android Typography.kt → web rem) */
export const Typography: Record<string, TextStyle> = {
  displayLarge: {
    fontWeight: W400,
    fontSize: '3.5625rem',   // 57sp
    lineHeight: '4rem',      // 64sp
    letterSpacing: '-0.015625em', // -0.25sp
  },
  displayMedium: {
    fontWeight: W400,
    fontSize: '2.8125rem',   // 45sp
    lineHeight: '3.25rem',    // 52sp
  },
  displaySmall: {
    fontWeight: W400,
    fontSize: '2.25rem',     // 36sp
    lineHeight: '2.75rem',   // 44sp
  },
  headlineLarge: {
    fontWeight: W400,
    fontSize: '2rem',        // 32sp
    lineHeight: '2.5rem',   // 40sp
  },
  headlineMedium: {
    fontWeight: W400,
    fontSize: '1.75rem',     // 28sp
    lineHeight: '2.25rem',   // 36sp
  },
  headlineSmall: {
    fontWeight: W400,
    fontSize: '1.0625rem',   // 17sp
    lineHeight: '2rem',      // 32sp
  },
  titleLarge: {
    fontWeight: W700,
    fontSize: '1.25rem',     // 20sp
    lineHeight: '1.75rem',   // 28sp
  },
  titleMedium: {
    fontWeight: W700,
    fontSize: '1rem',        // 16sp
    lineHeight: '1.5rem',    // 24sp
    letterSpacing: '0.00625em', // 0.1sp
  },
  titleSmall: {
    fontWeight: W500,
    fontSize: '0.875rem',    // 14sp
    lineHeight: '1.25rem',   // 20sp
    letterSpacing: '0.00625em',
  },
  bodyLarge: {
    fontWeight: W400,
    fontSize: '1rem',        // 16sp
    lineHeight: '1.5rem',    // 24sp
    letterSpacing: '0.03125em', // 0.5sp
  },
  bodyMedium: {
    fontWeight: W400,
    fontSize: '0.875rem',    // 14sp
    lineHeight: '1.25rem',   // 20sp
    letterSpacing: '0.015625em', // 0.25sp
  },
  bodySmall: {
    fontWeight: W400,
    fontSize: '0.75rem',    // 12sp
    lineHeight: '1rem',      // 16sp
    letterSpacing: '0.025em',   // 0.4sp
  },
  labelLarge: {
    fontWeight: W400,
    fontSize: '0.875rem',    // 14sp
    lineHeight: '1.25rem',   // 20sp
    letterSpacing: '0.00625em',
  },
  labelMedium: {
    fontWeight: W400,
    fontSize: '0.75rem',    // 12sp
    lineHeight: '1rem',      // 16sp
    letterSpacing: '0.03125em',
  },
  labelSmall: {
    fontFamily: 'ui-monospace, monospace',
    fontWeight: W500,
    fontSize: '0.625rem',   // 10sp
    lineHeight: '1rem',     // 16sp
  },
} as const;

export type TypographyKey = keyof typeof Typography;

/** Converts a Typography style to React CSSProperties (for inline or CSS-in-JS) */
export function typographyToStyle(key: TypographyKey): CSSProperties {
  const t = Typography[key];
  return {
    fontWeight: t.fontWeight,
    fontSize: t.fontSize,
    lineHeight: t.lineHeight,
    ...(t.letterSpacing != null && { letterSpacing: t.letterSpacing }),
    ...(t.fontFamily != null && { fontFamily: t.fontFamily }),
  };
}
