/**
 * Route paths and screen builders (aligned with Android WhatsAppScreens.kt).
 * Single source of truth for URLs; use these instead of string literals.
 *
 * Android: sealed class WhatsAppScreens(route, navArguments) with Home, Messages(channelId), CallInfo(user).
 * Web: ROUTES + path builders; Messages and CallInfo are currently in-page on HOME.
 */

export const ROUTES = {
  /** OTP / phone verification (public) */
  VERIFY: '/verify',
  /** Main chat screen (private) — Android Home */
  HOME: '/',
  /** User profile and settings (private) */
  PROFILE: '/profile',
  /** Messages screen base (Android Messages; deep link not yet used) */
  MESSAGES: '/messages',
  /** Call info screen base (Android CallInfo; deep link not yet used) */
  CALL_INFO: '/call_info',
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];

/** Build profile route (Android has no profile in WhatsAppScreens; we use /profile and /profile/:userId). */
export function profilePath(userId?: string): string {
  if (userId) return `${ROUTES.PROFILE}/${userId}`;
  return ROUTES.PROFILE;
}

/** Build messages route with channelId (Android Messages.createRoute(channelId)). Currently in-page on HOME. */
export function messagesPath(channelId: string): string {
  return `${ROUTES.MESSAGES}/${encodeURIComponent(channelId)}`;
}

/** Build call info route with userId (Android CallInfo.createRoute(whatsAppUser)). Currently in-page via CallHistoryDetails. */
export function callInfoPath(userId: string): string {
  return `${ROUTES.CALL_INFO}/${encodeURIComponent(userId)}`;
}
