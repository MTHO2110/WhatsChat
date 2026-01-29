/**
 * User model types (aligned with Android core/model WhatsAppUser.kt).
 * Android: @Parcelize @Serializable data class WhatsAppUser
 * Web: plain interfaces; id added for API/DB.
 */

/**
 * Android WhatsAppUser.kt parity.
 * Fields map 1:1; dateOfBirth/registrationDate are epoch ms (Long in Kotlin).
 */
export interface WhatsAppUser {
  gender: string;
  name: string;
  location: string;
  email: string;
  login: string;
  dateOfBirth: number;
  registrationDate: number;
  phone: string;
  cell: string;
  picture: string;
  nationality: string;
}

/**
 * App user shape used in UI (participants, friends, profile).
 * Aligns with server User model and AuthUser; id from API/DB.
 */
export interface User {
  id: string;
  displayName: string;
  phoneNumber?: string;
  username?: string;
  email?: string;
  about?: string;
  profilePicture?: string;
  isVerified?: boolean;
  /** From friends API */
  isFriend?: boolean;
  hasPendingRequest?: boolean;
  isOnline?: boolean;
}

/** Map Android WhatsAppUser to app User where possible (e.g. sample/demo API). */
export function mapWhatsAppUserToUser(
  w: WhatsAppUser,
  id: string
): User {
  return {
    id,
    displayName: w.name,
    phoneNumber: w.phone || w.cell || undefined,
    email: w.email || undefined,
    username: w.login || undefined,
    profilePicture: w.picture || undefined,
  };
}
