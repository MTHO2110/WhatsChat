/**
 * Design system colors (aligned with Android Color.kt).
 * Hex values match GetStream WhatsApp clone theme.
 */

/** GREEN200 - Light green tint */
export const GREEN200 = '#e2ffc7';

/** GREEN300 */
export const GREEN300 = '#7eb0ad';

/** GREEN400 */
export const GREEN400 = '#16cc3e';

/** GREEN450 - Primary accent (1AA05B in Android) */
export const GREEN450 = '#1aa05b';

/** GREEN500 */
export const GREEN500 = '#19887a';

/** GREEN600 - Own message dark / dark theme */
export const GREEN600 = '#0e5e55';

/** GREEN700 */
export const GREEN700 = '#00574b';

/** DARK_GREEN200 */
export const DARK_GREEN200 = '#232d36';

/** DARK_GREEN300 - App background dark */
export const DARK_GREEN300 = '#101d25';

/** WHITE200 - Light gray/white tint */
export const WHITE200 = '#e0e0e0';

/** BLACK200 - Dark text (alpha FA in Android) */
export const BLACK200 = '#212020';

/** GRAY100 (alpha C1 in Android) */
export const GRAY100 = 'rgba(239, 240, 243, 0.76)';

/** GRAY200 - Secondary text / tertiary */
export const GRAY200 = '#88898b';

/** Shimmer highlight (alpha A3 in Android) */
export const shimmerHighLight = 'rgba(194, 194, 194, 0.64)';

/**
 * Tab primary color (aligned with Android getTabPrimaryColor()).
 * Dark theme → GREEN450; light → WHITE200.
 */
export function getTabPrimaryColor(isDark: boolean): string {
  return isDark ? GREEN450 : WHITE200;
}

/**
 * Title text color (aligned with Android getTitleColor()).
 * Dark theme → WHITE200; light → BLACK200.
 */
export function getTitleColor(isDark: boolean): string {
  return isDark ? WHITE200 : BLACK200;
}
