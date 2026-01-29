import { io, Socket } from 'socket.io-client';
import api from './api';
import logger from '../utils/logger';

/**
 * ChatService - Centralized chat client management
 * Similar to StreamChatInitializer in Android, but for our Socket.IO implementation
 * Provides:
 * - Offline message queuing
 * - Message persistence
 * - Reconnection handling
 * - Event management
 */
class ChatService {
  private socket: Socket | null = null;
  private isConnected: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private offlineMessages: Array<{
    roomId: string;
    content: string;
    type: string;
    timestamp: Date;
  }> = [];
  private listeners: Map<string, Set<Function>> = new Map();
  private userId: string | null = null;
  private token: string | null = null;

  /**
   * Initialize the chat client
   * @param userId - Current user ID
   * @param token - Authentication token
   */
  initialize(userId: string, token: string) {
    this.userId = userId;
    this.token = token;

    // Load offline messages from localStorage
    this.loadOfflineMessages();

    // Initialize Socket.IO connection
    this.connect();
  }

  /**
   * Connect to the Socket.IO server
   */
  private connect() {
    if (!this.userId || !this.token) {
      logger.warn('ChatService: Cannot connect without userId and token');
      return;
    }

    // Close existing connection if any
    if (this.socket) {
      this.socket.close();
    }

    const serverUrl = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5001';
    
    this.socket = io(serverUrl, {
      auth: { token: this.token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: this.maxReconnectAttempts,
      timeout: 20000,
    });

    this.setupEventHandlers();
  }

  /**
   * Setup Socket.IO event handlers
   */
  private setupEventHandlers() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      logger.info('ChatService: Connected to server');
      logger.socket('connected', { userId: this.userId });
      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.emit('connected', {});
      
      // Sync offline messages when reconnected
      this.syncOfflineMessages();
    });

    this.socket.on('disconnect', (reason) => {
      logger.warn('ChatService: Disconnected from server', reason);
      logger.socket('disconnected', { reason });
      this.isConnected = false;
      this.emit('disconnected', { reason });
    });

    this.socket.on('connect_error', (error) => {
      logger.error('ChatService: Connection error', error);
      this.reconnectAttempts++;
      this.emit('connection-error', { error, attempts: this.reconnectAttempts });
    });

    this.socket.on('reconnect', (attemptNumber) => {
      logger.info(`ChatService: Reconnected after ${attemptNumber} attempts`);
      logger.socket('reconnected', { attempts: attemptNumber });
      this.emit('reconnected', { attempts: attemptNumber });
    });

    this.socket.on('reconnect_attempt', (attemptNumber) => {
      logger.debug(`ChatService: Reconnection attempt ${attemptNumber}`);
      logger.socket('reconnect-attempt', { attempts: attemptNumber });
      this.emit('reconnect-attempt', { attempts: attemptNumber });
    });

    this.socket.on('reconnect_failed', () => {
      logger.error('ChatService: Reconnection failed after max attempts');
      logger.socket('reconnect-failed', {});
      this.emit('reconnect-failed', {});
    });

    // Message events
    this.socket.on('message', (data) => {
      logger.chat('message-received', { roomId: data.roomId, type: data.type });
      this.emit('message', data);
      // Persist message to localStorage
      this.persistMessage(data);
    });

    this.socket.on('message-history', (data) => {
      logger.chat('message-history', { count: Array.isArray(data) ? data.length : 0 });
      this.emit('message-history', data);
    });

    this.socket.on('typing', (data) => {
      logger.chat('typing', data);
      this.emit('typing', data);
    });

    this.socket.on('stop-typing', (data) => {
      logger.chat('stop-typing', data);
      this.emit('stop-typing', data);
    });

    this.socket.on('user-online', (data) => {
      logger.chat('user-online', data);
      this.emit('user-online', data);
    });

    this.socket.on('user-offline', (data) => {
      logger.chat('user-offline', data);
      this.emit('user-offline', data);
    });
  }

  /**
   * Send a message
   * @param roomId - Room/conversation ID
   * @param content - Message content
   * @param type - Message type (text, image, video, etc.)
   */
  sendMessage(roomId: string, content: string, type: string = 'text') {
    if (!this.socket || !this.isConnected) {
      // Queue message for offline sending
      this.queueOfflineMessage(roomId, content, type);
      logger.warn('ChatService: Message queued (offline)', { roomId, type });
      return;
    }

    logger.chat('message-sent', { roomId, type, contentLength: content.length });
    this.socket.emit('send-message', {
      roomId,
      content,
      type,
    });
  }

  /**
   * Join a room/conversation
   * @param roomId - Room ID to join
   */
  joinRoom(roomId: string) {
    if (!this.socket || !this.isConnected) {
      logger.warn('ChatService: Cannot join room (not connected)', { roomId });
      return;
    }

    logger.chat('join-room', { roomId });
    this.socket.emit('join-room', { roomId });
  }

  /**
   * Leave a room/conversation
   * @param roomId - Room ID to leave
   */
  leaveRoom(roomId: string) {
    if (!this.socket || !this.isConnected) {
      return;
    }

    this.socket.emit('leave-room', { roomId });
  }

  /**
   * Send typing indicator
   * @param roomId - Room ID
   */
  sendTyping(roomId: string) {
    if (!this.socket || !this.isConnected) {
      return;
    }

    this.socket.emit('typing', { roomId });
  }

  /**
   * Stop typing indicator
   * @param roomId - Room ID
   */
  stopTyping(roomId: string) {
    if (!this.socket || !this.isConnected) {
      return;
    }

    this.socket.emit('stop-typing', { roomId });
  }

  /**
   * Queue message for offline sending
   */
  private queueOfflineMessage(roomId: string, content: string, type: string) {
    const message = {
      roomId,
      content,
      type,
      timestamp: new Date(),
    };

    this.offlineMessages.push(message);
    this.saveOfflineMessages();
  }

  /**
   * Sync offline messages when reconnected
   */
  private async syncOfflineMessages() {
    if (this.offlineMessages.length === 0) return;

    logger.info(`ChatService: Syncing ${this.offlineMessages.length} offline messages`);

    const messagesToSync = [...this.offlineMessages];
    this.offlineMessages = [];

    for (const message of messagesToSync) {
      try {
        // Try to send via API as fallback
        await api.post('/message', {
          roomId: message.roomId,
          content: message.content,
          type: message.type,
        });
      } catch (error) {
        logger.error('ChatService: Failed to sync offline message', error);
        // Re-queue if sync fails
        this.offlineMessages.push(message);
      }
    }

    this.saveOfflineMessages();
  }

  /**
   * Persist message to localStorage
   */
  private persistMessage(message: any) {
    try {
      const key = `chat_messages_${message.roomId}`;
      const existing = localStorage.getItem(key);
      const messages = existing ? JSON.parse(existing) : [];
      
      messages.push({
        ...message,
        timestamp: message.timestamp || new Date().toISOString(),
      });

      // Keep only last 100 messages per room
      const recentMessages = messages.slice(-100);
      localStorage.setItem(key, JSON.stringify(recentMessages));
    } catch (error) {
      logger.error('ChatService: Failed to persist message', error);
    }
  }

  /**
   * Load offline messages from localStorage
   */
  private loadOfflineMessages() {
    try {
      const key = 'chat_offline_messages';
      const stored = localStorage.getItem(key);
      if (stored) {
        this.offlineMessages = JSON.parse(stored).map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        }));
      }
    } catch (error) {
      logger.error('ChatService: Failed to load offline messages', error);
    }
  }

  /**
   * Save offline messages to localStorage
   */
  private saveOfflineMessages() {
    try {
      const key = 'chat_offline_messages';
      localStorage.setItem(key, JSON.stringify(this.offlineMessages));
    } catch (error) {
      logger.error('ChatService: Failed to save offline messages', error);
    }
  }

  /**
   * Get persisted messages for a room
   */
  getPersistedMessages(roomId: string): any[] {
    try {
      const key = `chat_messages_${roomId}`;
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      logger.error('ChatService: Failed to get persisted messages', error);
      return [];
    }
  }

  /**
   * Subscribe to an event
   */
  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  /**
   * Unsubscribe from an event
   */
  off(event: string, callback: Function) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.delete(callback);
    }
  }

  /**
   * Emit an event to all listeners
   */
  private emit(event: string, data: any) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach((callback) => {
        try {
          callback(data);
        } catch (error) {
          logger.error(`ChatService: Error in event listener for ${event}`, error);
        }
      });
    }
  }

  /**
   * Get connection status
   */
  getConnectionStatus() {
    return {
      connected: this.isConnected,
      socket: this.socket,
      reconnectAttempts: this.reconnectAttempts,
    };
  }

  /**
   * Disconnect and cleanup
   */
  disconnect() {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.isConnected = false;
    this.listeners.clear();
  }

  /**
   * Reconnect manually
   */
  reconnect() {
    if (this.userId && this.token) {
      this.connect();
    }
  }
}

// Export singleton instance
export const chatService = new ChatService();
export default chatService;
