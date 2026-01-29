# Design System (Web)

Web equivalent of the Android **core:designsystem** module.

## Android → Web mapping

| Android (core/designsystem) | Web (client/src/designsystem + theme) |
|----------------------------|--------------------------------------|
| Landscapist Glide / animation / placeholder | `<img>`, Cloudinary, CSS |
| Compose runtime, UI, Material3, Foundation | React, CSS variables, `theme/WhatsAppTheme.css` |
| Material Icons Extended | `react-icons` (Fi*, Md*, etc.) |
| ConstraintLayout Compose | Flexbox, Grid, CSS |

## Usage

- **Tokens**: `import { colors, spacing, radius } from '@/designsystem'`
- **Theme**: `import { useWhatsAppTheme, WhatsAppThemeProvider } from '@/designsystem'`
- **Typography**: `import { Typography, typographyToStyle } from '@/designsystem'` — use `Typography.titleLarge`, `typographyToStyle('bodyMedium')` for inline styles.
- **CSS**: Use `var(--whatsapp-primary)`, `var(--whatsapp-app-bg)`, `var(--whatsapp-typo-title-large)` etc. (see `theme/WhatsAppTheme.css`)

## Tokens

- `tokens.ts`: colors (GREEN450, GREEN500, GREEN600, DARK_GREEN300, GRAY200), spacing, radius.
- Theme provider sets CSS variables from these values for light/dark mode.

## Typography

- `theme/Typography.ts`: Material 3 type scale (displayLarge/Small, headline*, title*, body*, label*) aligned with Android `Typography.kt`. Sizes in rem; use `typographyToStyle('titleMedium')` for React `style` or CSS-in-JS.
