/**
 * Model / domain types (aligned with Android core/model).
 * Re-exports UI state and domain interfaces for a single import.
 */

export {
  type UiState,
  idle,
  loading,
  success,
  error,
  isIdle,
  isLoading,
  isSuccess,
  isError,
  getData,
  getError,
} from './uistate';

export type {
  CallHistoryExtensive,
  CallListState,
  StatusListState,
  AuthUiState,
  ChatListState,
  MessageUiState,
  CallHistoryUser,
  CallRecord,
  StatusItem,
  StatusGroup,
  AuthUser,
  ConversationSummary,
} from './uistate';

export type { WhatsAppUser, User } from './user';
export { mapWhatsAppUserToUser } from './user';
