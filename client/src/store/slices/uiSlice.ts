import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UIState {
  sidebarOpen: boolean;
  showEmojiPicker: boolean;
  showFilePicker: boolean;
  activeTab: 'chats' | 'friends' | 'status' | 'groups';
  theme: 'light' | 'dark';
}

const initialState: UIState = {
  sidebarOpen: true,
  showEmojiPicker: false,
  showFilePicker: false,
  activeTab: 'chats',
  theme: 'light',
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload;
    },
    toggleEmojiPicker: (state) => {
      state.showEmojiPicker = !state.showEmojiPicker;
    },
    setEmojiPicker: (state, action: PayloadAction<boolean>) => {
      state.showEmojiPicker = action.payload;
    },
    toggleFilePicker: (state) => {
      state.showFilePicker = !state.showFilePicker;
    },
    setFilePicker: (state, action: PayloadAction<boolean>) => {
      state.showFilePicker = action.payload;
    },
    setActiveTab: (state, action: PayloadAction<'chats' | 'friends' | 'status' | 'groups'>) => {
      state.activeTab = action.payload;
    },
    toggleTheme: (state) => {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
    },
  },
});

export const {
  toggleSidebar,
  setSidebarOpen,
  toggleEmojiPicker,
  setEmojiPicker,
  toggleFilePicker,
  setFilePicker,
  setActiveTab,
  toggleTheme,
} = uiSlice.actions;
export default uiSlice.reducer;
