/**
 * Shared UI state types (aligned with Android uistate / SealedX pattern).
 * Every screen follows the same loading | success | error shape.
 */

/** Discriminated union: Loading | Success<T> | Error */
export type UiState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: string };

/** Create idle state */
export function idle<T>(): UiState<T> {
  return { status: 'idle' };
}

/** Create loading state */
export function loading<T>(): UiState<T> {
  return { status: 'loading' };
}

/** Create success state */
export function success<T>(data: T): UiState<T> {
  return { status: 'success', data };
}

/** Create error state */
export function error<T>(message: string): UiState<T> {
  return { status: 'error', error: message };
}

/** Type guards */
export function isIdle<T>(s: UiState<T>): s is { status: 'idle' } {
  return s.status === 'idle';
}
export function isLoading<T>(s: UiState<T>): s is { status: 'loading' } {
  return s.status === 'loading';
}
export function isSuccess<T>(s: UiState<T>): s is { status: 'success'; data: T } {
  return s.status === 'success';
}
export function isError<T>(s: UiState<T>): s is { status: 'error'; error: string } {
  return s.status === 'error';
}

/** Get data or undefined */
export function getData<T>(state: UiState<T>): T | undefined {
  return isSuccess(state) ? state.data : undefined;
}

/** Get error or undefined */
export function getError<T>(state: UiState<T>): string | undefined {
  return isError(state) ? state.error : undefined;
}

// --- Domain-specific state types (for type safety and documentation) ---

/**
 * Wrapper for call history list in Success state (aligned with Android WhatsAppUserExtensive).
 * Use when success payload is a single object with a list, e.g. UiState<CallHistoryExtensive>.
 */
export interface CallHistoryExtensive {
  callHistoryList: CallHistoryUser[];
}

/** Call list UI state: same as UiState<CallHistoryUser[]> (or UiState<CallHistoryExtensive>) */
export type CallListState = UiState<CallHistoryUser[]>;

/** Status list UI state: same as UiState<StatusGroup[]> */
export type StatusListState = UiState<StatusGroup[]>;

/** Auth UI state: loading | authenticated (user) | unauthenticated | error */
export type AuthUiState =
  | { status: 'loading' }
  | { status: 'authenticated'; user: AuthUser }
  | { status: 'unauthenticated' }
  | { status: 'error'; error: string };

/** Chat list UI state */
export type ChatListState = UiState<ConversationSummary[]>;

/** Message window UI state (aligns with MessageStateData) */
export type MessageUiState = UiState<any[]>;

// Placeholder interfaces (actual shapes come from slices/models)
export interface CallHistoryUser {
  userId: string;
  user: { id: string; displayName: string; phoneNumber?: string; profilePicture?: string };
  lastCall: CallRecord;
  callCount: number;
}
export interface CallRecord {
  id: string;
  callerId: string;
  receiverId: string;
  type: 'voice' | 'video';
  status: string;
  duration: number;
  startedAt: string;
  endedAt: string | null;
  direction: 'incoming' | 'outgoing';
  createdAt: string;
}

export interface StatusItem {
  id: string;
  userId: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  createdAt: string;
  expiresAt: string;
  displayName?: string;
  isOwn?: boolean;
  viewCount?: number;
  hasViewed?: boolean;
}
export interface StatusGroup {
  userId: string;
  displayName: string;
  profilePicture?: string;
  statuses: StatusItem[];
  latestStatus: StatusItem;
  isOwn: boolean;
}

export interface AuthUser {
  id: string;
  displayName: string;
  phoneNumber?: string;
  username?: string;
  email?: string;
  about?: string;
  isVerified?: boolean;
}

export interface ConversationSummary {
  id: string;
  participant?: { id: string; displayName: string; phoneNumber?: string; about?: string };
  isGroup?: boolean;
  groupName?: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount?: number;
}
