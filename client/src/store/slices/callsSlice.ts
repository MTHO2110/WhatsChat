import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { UiState } from '../../types';
import { loading, success, error as errorState, isSuccess } from '../../types';

interface Call {
  id: string;
  callerId: string;
  receiverId: string;
  type: 'voice' | 'video';
  status: 'missed' | 'answered' | 'rejected' | 'cancelled';
  duration: number;
  startedAt: string;
  endedAt: string | null;
  direction: 'incoming' | 'outgoing';
  createdAt: string;
}

export interface CallHistoryUser {
  userId: string;
  user: {
    id: string;
    displayName: string;
    phoneNumber?: string;
    profilePicture?: string;
  };
  lastCall: Call;
  callCount: number;
}

interface CallsState {
  uiState: UiState<CallHistoryUser[]>;
  userCallHistory: Record<string, Call[]>;
}

const initialState: CallsState = {
  uiState: { status: 'idle' },
  userCallHistory: {},
};

const callsSlice = createSlice({
  name: 'calls',
  initialState,
  reducers: {
    setCallHistory: (state, action: PayloadAction<CallHistoryUser[]>) => {
      state.uiState = success(action.payload);
    },
    setUserCallHistory: (state, action: PayloadAction<{ userId: string; calls: Call[] }>) => {
      state.userCallHistory[action.payload.userId] = action.payload.calls;
    },
    addCall: (state, action: PayloadAction<Call>) => {
      const call = action.payload;
      const otherUserId = call.direction === 'outgoing' ? call.receiverId : call.callerId;
      if (isSuccess(state.uiState)) {
        const list = state.uiState.data;
        const existingIndex = list.findIndex((ch) => ch.userId === otherUserId);
        if (existingIndex >= 0) {
          list[existingIndex].lastCall = call;
          list[existingIndex].callCount += 1;
          const item = list.splice(existingIndex, 1)[0];
          list.unshift(item);
        }
      }
    },
    updateCall: (state, action: PayloadAction<Call>) => {
      const updatedCall = action.payload;
      const otherUserId =
        updatedCall.direction === 'outgoing' ? updatedCall.receiverId : updatedCall.callerId;
      if (isSuccess(state.uiState)) {
        const historyItem = state.uiState.data.find((ch) => ch.userId === otherUserId);
        if (historyItem && historyItem.lastCall.id === updatedCall.id) {
          historyItem.lastCall = updatedCall;
        }
      }
      if (state.userCallHistory[otherUserId]) {
        const callIndex = state.userCallHistory[otherUserId].findIndex((c) => c.id === updatedCall.id);
        if (callIndex >= 0) {
          state.userCallHistory[otherUserId][callIndex] = updatedCall;
        }
      }
    },
    setLoading: (state) => {
      state.uiState = loading();
    },
    setError: (state, action: PayloadAction<string>) => {
      state.uiState = errorState(action.payload);
    },
  },
});

export const {
  setCallHistory,
  setUserCallHistory,
  addCall,
  updateCall,
  setLoading,
  setError,
} = callsSlice.actions;

export default callsSlice.reducer;
