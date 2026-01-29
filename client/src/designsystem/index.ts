/**
 * Web design system entry (aligned with Android core:designsystem).
 *
 * Android module (build.gradle.kts) provides:
 * - Landscapist (Glide): image loading → web: <img>, Cloudinary, URL
 * - Compose runtime, UI, Material, Material3, Foundation, ConstraintLayout
 *   → web: React, CSS variables, theme, layout (flex/grid)
 * - Material Icons Extended → web: react-icons (Fi*, Md*, etc.)
 *
 * This folder centralizes tokens and re-exports theme for a single design-system import.
 */

export { colors, spacing, radius } from './tokens';
export type { Colors, Spacing, Radius } from './tokens';

export type { BackgroundTheme } from './theme';
export {
  defaultBackgroundTheme,
  getBackgroundTheme,
  Typography,
  typographyToStyle,
  GREEN200,
  GREEN300,
  GREEN400,
  GREEN450,
  GREEN500,
  GREEN600,
  GREEN700,
  DARK_GREEN200,
  DARK_GREEN300,
  WHITE200,
  BLACK200,
  GRAY100,
  GRAY200,
  shimmerHighLight,
  getTabPrimaryColor,
  getTitleColor,
} from './theme';
export type { TextStyle, TypographyKey } from './theme';

export {
  ArrowBack,
  Camera,
  Message,
  Search,
  MoreVert,
  Call,
  Video,
  Mic,
  WhatsAppIcons,
} from './icons';
export type { IconComponent } from './icons';

export {
  Background,
  WhatsAppError,
  WhatsAppLoadingColumn,
  WhatsAppLoadingIndicator,
} from './components';

// Re-export theme so consumers can import from designsystem or theme
export {
  WhatsAppThemeProvider,
  useWhatsAppTheme,
} from '../theme/WhatsAppTheme';
export type { ThemeMode } from '../theme/WhatsAppTheme';
