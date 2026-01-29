/**
 * Route argument encoding/decoding (aligned with Android navtypes/WhatsAppUserType.kt).
 * Android: NavType<WhatsAppUser> with parseValue(Json.decodeFromString) and
 * encodeToString(Uri.encode(Json.encodeToString(whatsAppUser))).
 * Web: we usually pass userId in the path and load user on the screen; these helpers
 * exist when you need to pass a serialized user in the URL (e.g. query param).
 */

import type { User } from '../types';

/** Key for user in route/query (Android CallInfo.KEY_USER = "user"). */
export const ROUTE_KEY_USER = 'user';

/**
 * Encode User for use in a route segment or query param (web equivalent of WhatsAppUserType.encodeToString).
 * Uses JSON.stringify + encodeURIComponent so the value is safe in URLs.
 */
export function encodeUserForRoute(user: User): string {
  return encodeURIComponent(JSON.stringify(user));
}

/**
 * Decode User from a route segment or query param (web equivalent of WhatsAppUserType.parseValue).
 * Uses decodeURIComponent + JSON.parse. Returns null if parsing fails.
 */
export function decodeUserFromRoute(encoded: string): User | null {
  try {
    const decoded = decodeURIComponent(encoded);
    const parsed = JSON.parse(decoded) as User;
    return parsed && typeof parsed.id === 'string' && typeof parsed.displayName === 'string'
      ? parsed
      : null;
  } catch {
    return null;
  }
}
