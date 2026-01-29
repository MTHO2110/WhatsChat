import { useState, useEffect, useCallback } from 'react';
import { useAppDispatch } from '../store/hooks';
import { setMessages } from '../store/slices/chatSlice';
import messageService, { MessageState, MessageStateData, MessageEvent } from '../services/messageService';
import logger from '../utils/logger';

/**
 * useMessageViewModel Hook
 * React hook that mimics the Android WhatsAppMessagesViewModel pattern
 * Provides state management and event handling for messages
 */
export const useMessageViewModel = (channelId?: string) => {
  const dispatch = useAppDispatch();
  const [state, setState] = useState<MessageStateData>({
    state: MessageState.Idle,
    messages: [],
    error: null,
  });

  // Subscribe to message service state changes
  useEffect(() => {
    const unsubscribe = messageService.subscribe((newState) => {
      setState(newState);
      
      // Sync with Redux when messages are loaded
      if (newState.state === MessageState.Success && channelId && newState.messages.length > 0) {
        dispatch(setMessages({ roomId: channelId, messages: newState.messages }));
      }
    });

    return unsubscribe;
  }, [channelId, dispatch]);

  // Auto-fetch channel when channelId changes (similar to LaunchedEffect)
  useEffect(() => {
    if (channelId) {
      handleEvent({ type: 'FETCH_CHANNEL', channelId });
    }
  }, [channelId]);

  /**
   * Handle events (similar to handleEvents in ViewModel)
   */
  const handleEvent = useCallback(async (event: MessageEvent) => {
    try {
      await messageService.handleEvent(event);
    } catch (error: any) {
      logger.error('Error handling message event', error);
      setState(prev => ({
        ...prev,
        state: MessageState.Error,
        error: error.message || 'An error occurred',
      }));
    }
  }, []);

  /**
   * Fetch channel data
   */
  const fetchChannel = useCallback((channelId: string) => {
    handleEvent({ type: 'FETCH_CHANNEL', channelId });
  }, [handleEvent]);

  /**
   * Send a message
   */
  const sendMessage = useCallback((roomId: string, content: string, messageType: string = 'text') => {
    handleEvent({ type: 'SEND_MESSAGE', roomId, content, messageType });
  }, [handleEvent]);

  /**
   * Delete a message
   */
  const deleteMessage = useCallback((roomId: string, messageId: string) => {
    handleEvent({ type: 'DELETE_MESSAGE', roomId, messageId });
  }, [handleEvent]);

  /**
   * Mark messages as read
   */
  const markAsRead = useCallback((roomId: string) => {
    handleEvent({ type: 'MARK_AS_READ', roomId });
  }, [handleEvent]);

  /**
   * Reset state
   */
  const reset = useCallback(() => {
    messageService.reset();
  }, []);

  return {
    // State
    state: state.state,
    messages: state.messages,
    error: state.error,
    isLoading: state.state === MessageState.Loading,
    isSuccess: state.state === MessageState.Success,
    isError: state.state === MessageState.Error,

    // Actions
    fetchChannel,
    sendMessage,
    deleteMessage,
    markAsRead,
    reset,
    handleEvent,
  };
};

export default useMessageViewModel;
