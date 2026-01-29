import api from './api';
import chatService from './chatService';
import logger from '../utils/logger';

/**
 * Message Service - Manages message state and operations
 * Similar to WhatsAppMessagesViewModel in Android
 */

export enum MessageState {
  Loading = 'loading',
  Success = 'success',
  Error = 'error',
  Idle = 'idle',
}

export interface MessageStateData {
  state: MessageState;
  messages: any[];
  error?: string | null;
}

export type MessageEvent =
  | { type: 'FETCH_CHANNEL'; channelId: string }
  | { type: 'SEND_MESSAGE'; roomId: string; content: string; messageType: string }
  | { type: 'DELETE_MESSAGE'; roomId: string; messageId: string }
  | { type: 'MARK_AS_READ'; roomId: string };

/**
 * Message Service Class
 * Handles message operations and state management
 */
class MessageService {
  private stateListeners: Set<(state: MessageStateData) => void> = new Set();
  private currentState: MessageStateData = {
    state: MessageState.Idle,
    messages: [],
    error: null,
  };

  /**
   * Subscribe to state changes
   */
  subscribe(listener: (state: MessageStateData) => void) {
    this.stateListeners.add(listener);
    // Immediately call with current state
    listener(this.currentState);
    
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  /**
   * Update state and notify listeners
   */
  private setState(newState: Partial<MessageStateData>) {
    this.currentState = { ...this.currentState, ...newState };
    this.stateListeners.forEach(listener => listener(this.currentState));
  }

  /**
   * Handle events (similar to handleEvents in ViewModel)
   */
  async handleEvent(event: MessageEvent): Promise<void> {
    switch (event.type) {
      case 'FETCH_CHANNEL':
        await this.fetchChannel(event.channelId);
        break;
      case 'SEND_MESSAGE':
        await this.sendMessage(event.roomId, event.content, event.messageType);
        break;
      case 'DELETE_MESSAGE':
        await this.deleteMessage(event.roomId, event.messageId);
        break;
      case 'MARK_AS_READ':
        await this.markAsRead(event.roomId);
        break;
    }
  }

  /**
   * Fetch channel data (similar to fetchChannel in ViewModel)
   */
  private async fetchChannel(channelId: string): Promise<void> {
    this.setState({ state: MessageState.Loading, error: null });
    
    try {
      logger.chat('fetching-channel', { channelId });

      // Try to load persisted messages first
      const persistedMessages = chatService.getPersistedMessages(channelId);
      if (persistedMessages.length > 0) {
        logger.chat('loaded-persisted-messages', { count: persistedMessages.length });
        this.setState({
          state: MessageState.Success,
          messages: persistedMessages,
        });
      }

      // Fetch from API
      const response = await api.get(`/message/${channelId}`);
      const messages = response.data.data || response.data.messages || [];

      if (messages.length > 0) {
        logger.chat('fetched-message-history', { count: messages.length });
        this.setState({
          state: MessageState.Success,
          messages,
        });
      } else if (persistedMessages.length === 0) {
        // No messages found
        this.setState({
          state: MessageState.Success,
          messages: [],
        });
      }
    } catch (error: any) {
      logger.error('Failed to fetch channel', error);
      const errorMessage = error.response?.data?.error || error.message || 'Failed to fetch messages';
      
      if (error.response?.status === 404) {
        // 404 is okay for new conversations
        this.setState({
          state: MessageState.Success,
          messages: [],
        });
      } else {
        this.setState({
          state: MessageState.Error,
          error: errorMessage,
        });
      }
    }
  }

  /**
   * Send a message
   */
  private async sendMessage(roomId: string, content: string, type: string = 'text'): Promise<void> {
    try {
      logger.chat('sending-message', { roomId, type });
      chatService.sendMessage(roomId, content, type);
    } catch (error: any) {
      logger.error('Failed to send message', error);
      throw error;
    }
  }

  /**
   * Delete a message
   */
  private async deleteMessage(roomId: string, messageId: string): Promise<void> {
    try {
      logger.chat('deleting-message', { roomId, messageId });
      await api.delete(`/message/${messageId}`);
    } catch (error: any) {
      logger.error('Failed to delete message', error);
      throw error;
    }
  }

  /**
   * Mark messages as read
   */
  private async markAsRead(roomId: string): Promise<void> {
    try {
      logger.chat('marking-as-read', { roomId });
      await api.post(`/message/${roomId}/read`);
    } catch (error: any) {
      logger.error('Failed to mark as read', error);
      // Don't throw - this is not critical
    }
  }

  /**
   * Get current state
   */
  getState(): MessageStateData {
    return this.currentState;
  }

  /**
   * Reset state
   */
  reset() {
    this.setState({
      state: MessageState.Idle,
      messages: [],
      error: null,
    });
  }
}

// Export singleton instance
export const messageService = new MessageService();
export default messageService;
