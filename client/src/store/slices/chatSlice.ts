import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface Message {
  id: string;
  roomId: string;
  userId: string;
  displayName: string;
  content: string;
  type: 'text' | 'image' | 'video' | 'file' | 'audio';
  timestamp: string;
  expiresAt?: string;
}

interface Conversation {
  id: string;
  participant?: {
    id: string;
    displayName: string;
    phoneNumber?: string;
    about?: string;
  };
  isGroup?: boolean;
  groupName?: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount?: number;
}

interface ChatState {
  conversations: Conversation[];
  activeConversation: Conversation | null;
  messages: Record<string, Message[]>;
  typingUsers: Record<string, string[]>;
  onlineUsers: string[]; // Changed from Set to Array for Redux serialization
}

const initialState: ChatState = {
  conversations: [],
  activeConversation: null,
  messages: {},
  typingUsers: {},
  onlineUsers: [],
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setConversations: (state, action: PayloadAction<Conversation[]>) => {
      state.conversations = action.payload;
    },
    addConversation: (state, action: PayloadAction<Conversation>) => {
      const exists = state.conversations.find(c => c.id === action.payload.id);
      if (!exists) {
        state.conversations.unshift(action.payload);
      }
    },
    setActiveConversation: (state, action: PayloadAction<Conversation | null>) => {
      state.activeConversation = action.payload;
    },
    setMessages: (state, action: PayloadAction<{ roomId: string; messages: Message[] }>) => {
      state.messages[action.payload.roomId] = action.payload.messages;
    },
    addMessage: (state, action: PayloadAction<Message>) => {
      const { roomId } = action.payload;
      if (!state.messages[roomId]) {
        state.messages[roomId] = [];
      }
      state.messages[roomId].push(action.payload);
      
      // Update conversation last message
      const conversation = state.conversations.find(c => c.id === roomId);
      if (conversation) {
        conversation.lastMessage = action.payload.content;
        conversation.lastMessageTime = action.payload.timestamp;
      }
    },
    removeMessage: (state, action: PayloadAction<{ roomId: string; messageId: string }>) => {
      const { roomId, messageId } = action.payload;
      if (state.messages[roomId]) {
        state.messages[roomId] = state.messages[roomId].filter(m => m.id !== messageId);
      }
    },
    setTyping: (state, action: PayloadAction<{ roomId: string; userId: string; displayName: string }>) => {
      const { roomId, displayName } = action.payload;
      if (!state.typingUsers[roomId]) {
        state.typingUsers[roomId] = [];
      }
      if (!state.typingUsers[roomId].includes(displayName)) {
        state.typingUsers[roomId].push(displayName);
      }
    },
    removeTyping: (state, action: PayloadAction<{ roomId: string; displayName: string }>) => {
      const { roomId, displayName } = action.payload;
      if (state.typingUsers[roomId]) {
        state.typingUsers[roomId] = state.typingUsers[roomId].filter(name => name !== displayName);
      }
    },
    setUserOnline: (state, action: PayloadAction<string>) => {
      if (!state.onlineUsers.includes(action.payload)) {
        state.onlineUsers.push(action.payload);
      }
    },
    setUserOffline: (state, action: PayloadAction<string>) => {
      state.onlineUsers = state.onlineUsers.filter(id => id !== action.payload);
    },
  },
});

export const {
  setConversations,
  addConversation,
  setActiveConversation,
  setMessages,
  addMessage,
  removeMessage,
  setTyping,
  removeTyping,
  setUserOnline,
  setUserOffline,
} = chatSlice.actions;
export default chatSlice.reducer;
