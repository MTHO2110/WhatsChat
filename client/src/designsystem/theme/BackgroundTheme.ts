/**
 * Background theme (aligned with Android Background.kt).
 * Android: BackgroundTheme(color, tonalElevation) + LocalBackgroundTheme.
 * Web: no CompositionLocal; use theme context colors.appBackground or this type.
 */

/** Equivalent to Android's BackgroundTheme data class */
export interface BackgroundTheme {
  /** Background color (Android: Color; web: CSS color string) */
  color: string;
  /** Tonal elevation in dp (Android: Dp; web: not used, 0 for parity) */
  tonalElevation: number;
}

/** Default background theme (unspecified → use theme app background) */
export const defaultBackgroundTheme: BackgroundTheme = {
  color: '',
  tonalElevation: 0,
};

/**
 * Build BackgroundTheme from theme colors (for use with Background component).
 * Mirrors what LocalBackgroundTheme would provide from theme.
 */
export function getBackgroundTheme(appBackground: string): BackgroundTheme {
  return {
    color: appBackground,
    tonalElevation: 0,
  };
}
