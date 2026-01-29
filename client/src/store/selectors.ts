import type { RootState } from './store';
import type { AuthUiState } from '../types';
import { isSuccess, isError, isLoading } from '../types';

/** Auth UI state derived from auth slice */
export function selectAuthUiState(state: RootState): AuthUiState {
  const { loading, user } = state.auth;
  if (loading) return { status: 'loading' };
  if (user) return { status: 'authenticated', user };
  return { status: 'unauthenticated' };
}

export function selectCallListUiState(state: RootState) {
  return state.calls.uiState;
}

export function selectStatusListUiState(state: RootState) {
  return state.status.uiState;
}

/** Convenience: is auth loading */
export function selectAuthLoading(state: RootState): boolean {
  return state.auth.loading;
}

/** Convenience: call list loading */
export function selectCallListLoading(state: RootState): boolean {
  return isLoading(state.calls.uiState);
}

/** Convenience: call list error */
export function selectCallListError(state: RootState): string | null {
  return isError(state.calls.uiState) ? state.calls.uiState.error : null;
}

/** Convenience: call history data (or empty array) */
export function selectCallHistory(state: RootState) {
  return isSuccess(state.calls.uiState) ? state.calls.uiState.data : [];
}

/** Convenience: status list loading */
export function selectStatusListLoading(state: RootState): boolean {
  return isLoading(state.status.uiState);
}

/** Convenience: status list error */
export function selectStatusListError(state: RootState): string | null {
  return isError(state.status.uiState) ? state.status.uiState.error : null;
}

/** Convenience: status groups (or empty array) */
export function selectStatusGroups(state: RootState) {
  return isSuccess(state.status.uiState) ? state.status.uiState.data : [];
}
