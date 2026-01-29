import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { UiState, StatusGroup } from '../../types';
import { loading, success, error as errorState } from '../../types';

interface StatusListState {
  uiState: UiState<StatusGroup[]>;
}

const initialState: StatusListState = {
  uiState: { status: 'idle' },
};

const statusSlice = createSlice({
  name: 'status',
  initialState,
  reducers: {
    setStatusList: (state, action: PayloadAction<StatusGroup[]>) => {
      state.uiState = success(action.payload);
    },
    setStatusLoading: (state) => {
      state.uiState = loading();
    },
    setStatusError: (state, action: PayloadAction<string>) => {
      state.uiState = errorState(action.payload);
    },
  },
});

export const { setStatusList, setStatusLoading, setStatusError } = statusSlice.actions;
export default statusSlice.reducer;
