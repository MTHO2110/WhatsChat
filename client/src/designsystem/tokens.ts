/**
 * Design system tokens (aligned with Android core:designsystem).
 * Maps to GetStream WhatsApp clone design system: colors, spacing, typography.
 * Android module: core/designsystem (Compose Material3, Landscapist, icons, foundation).
 */

/** Color tokens (match Android theme: GREEN200, GREEN450, GREEN500, GREEN600, DARK_GREEN300, GRAY200) */
export const colors = {
  /** Primary accent - GREEN450 */
  primary: '#25d366',
  /** Darker green - buttons, active */
  primaryDark: '#20ba5a',
  /** Light green - own message bubbles (light theme) - GREEN200 */
  ownMessageLight: '#d9fdd3',
  /** Own message bubbles (dark theme) - GREEN600 */
  ownMessageDark: '#005c4b',
  /** App background (dark) - DARK_GREEN300 */
  appBgDark: '#0b141a',
  /** App background (light) */
  appBgLight: '#f0f2f5',
  /** Surface (light) */
  surfaceLight: '#ffffff',
  /** Surface (dark) */
  surfaceDark: '#202c33',
  /** Text primary */
  textPrimary: '#111b21',
  /** Text primary (dark) */
  textPrimaryDark: '#e9edef',
  /** Text secondary - GRAY200 / onTertiary */
  textSecondary: '#667781',
  textSecondaryDark: '#8696a0',
  /** Border / divider */
  border: '#e9edef',
  borderDark: '#313d45',
  /** FAB / accent - GREEN500 */
  green500: '#25d366',
  /** Dark mode green tint */
  greenDarkMode: '#128c7e',
} as const;

/** Spacing scale (4px base, aligned with Material/Compose) */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

/** Border radius */
export const radius = {
  sm: 4,
  md: 8,
  lg: 12,
  full: 9999,
} as const;

export type Colors = typeof colors;
export type Spacing = typeof spacing;
export type Radius = typeof radius;
