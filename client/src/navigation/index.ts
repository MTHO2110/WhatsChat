/**
 * Navigation (aligned with Android core/navigation).
 * Re-exports routes and navigator context for a single import.
 */

export { ROUTES, profilePath, messagesPath, callInfoPath } from './routes';
export type { RoutePath } from './routes';

export { NavigatorProvider, useNavigator } from './NavigatorContext';
export type { AppNavigator, NavigateOptions } from './NavigatorContext';

export { ROUTE_KEY_USER, encodeUserForRoute, decodeUserFromRoute } from './navTypes';

export { TOP_LEVEL_TABS, TAB_KEYS } from './topLevelTabs';
export type { TabKey, TopLevelTab } from './topLevelTabs';
