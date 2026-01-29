import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { useAppSelector, useAppDispatch } from '../../store/hooks';
import { addMessage, setMessages, removeMessage, setTyping, removeTyping } from '../../store/slices/chatSlice';
import { setEmojiPicker, setFilePicker } from '../../store/slices/uiSlice';
import { useMessageViewModel } from '../../hooks/useMessageViewModel';
import MessageBubble from './MessageBubble';
import MessageTopBar from './MessageTopBar';
import VideoCall from '../VideoCall/VideoCall';
import EmojiPicker from './EmojiPicker';
import FilePicker from './FilePicker';
import Camera from '../Camera/Camera';
import { encryptMessage, decryptMessage } from '../../utils/encryption';
import { uploadToCloudinary, uploadVideoToCloudinary } from '../../utils/cloudinary';
import api from '../../services/api';
import chatService from '../../services/chatService';
import logger from '../../utils/logger';
import { ReactionType } from '../../services/reactionService';
import { WhatsAppLoadingIndicator, WhatsAppError } from '../../designsystem';
import type { User } from '../../types';
import { FiSmile, FiPaperclip, FiSend, FiCamera } from 'react-icons/fi';
import './ChatWindow.css';

interface Conversation {
  id: string;
  participant: User;
}

interface Message {
  id: string;
  roomId: string;
  userId: string;
  displayName: string;
  content: string;
  type: 'text' | 'image' | 'video' | 'file' | 'audio';
  timestamp: string;
  expiresIn?: number;
  expiresAt?: string;
  reactions?: Record<ReactionType, Array<{
    userId: string;
    displayName: string;
    timestamp: string;
  }>>;
}

const ChatWindow: React.FC<{ conversation: Conversation }> = ({ conversation }) => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const dispatch = useAppDispatch();
  const { showEmojiPicker, showFilePicker } = useAppSelector((state) => state.ui);
  
  // Use ViewModel pattern for message state management
  const messageViewModel = useMessageViewModel(conversation.id);
  
  // Also keep Redux state for real-time updates
  const reduxMessages = useAppSelector((state) => state.chat.messages[conversation.id] || []);
  const typingUsers = useAppSelector((state) => state.chat.typingUsers[conversation.id] || []);
  
  // Use ViewModel messages if available, otherwise fall back to Redux
  const messages = messageViewModel.messages.length > 0 ? messageViewModel.messages : reduxMessages;
  
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [disappearingMode, setDisappearingMode] = useState(false);
  const [expireTime, setExpireTime] = useState(10); // seconds
  const [encryptionEnabled, setEncryptionEnabled] = useState(true);
  const [encryptionKey, setEncryptionKey] = useState<string | null>(null);
  const [showVideoCall, setShowVideoCall] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // ViewModel automatically fetches channel when conversation.id changes
  // (handled by useMessageViewModel hook)

  // Setup socket listeners and join room
  useEffect(() => {
    if (!socket || !conversation) return;

    // Join room via chat service
    chatService.joinRoom(conversation.id);
    fetchEncryptionKey();

    const handleNewMessage = (message: Message) => {
      if (message.roomId === conversation.id) {
        dispatch(addMessage(message));
      }
    };

    const handleMessageHistory = (history: Message[]) => {
      dispatch(setMessages({ roomId: conversation.id, messages: history }));
    };

    const handleMessageDeleted = (data: { messageId: string }) => {
      dispatch(removeMessage({ roomId: conversation.id, messageId: data.messageId }));
    };

    const handleUserTyping = (data: { userId: string; displayName: string; roomId?: string }) => {
      if (data.roomId === conversation.id && data.userId !== user?.id) {
        dispatch(setTyping({ roomId: conversation.id, userId: data.userId, displayName: data.displayName }));
      }
    };

    const handleUserStoppedTyping = (data: { userId: string; roomId?: string }) => {
      if (data.roomId === conversation.id && data.userId !== user?.id) {
        dispatch(removeTyping({ roomId: conversation.id, displayName: conversation.participant.displayName }));
      }
    };

    const handleMessageReaction = (data: { messageId: string; reactionType: ReactionType; userId: string; reactions: any }) => {
      if (data.messageId) {
        dispatch(setMessages({
          roomId: conversation.id,
          messages: messages.map(m =>
            m.id === data.messageId
              ? { ...m, reactions: data.reactions }
              : m
          ),
        }));
      }
    };

    // Subscribe to chat service events
    chatService.on('message', handleNewMessage);
    chatService.on('message-history', handleMessageHistory);
    chatService.on('typing', handleUserTyping);
    chatService.on('stop-typing', handleUserStoppedTyping);

    // Also listen to socket directly for backward compatibility
    socket.on('new-message', handleNewMessage);
    socket.on('message-history', handleMessageHistory);
    socket.on('message-deleted', handleMessageDeleted);
    socket.on('user-typing', handleUserTyping);
    socket.on('user-stopped-typing', handleUserStoppedTyping);
    socket.on('message-reaction', handleMessageReaction);

    return () => {
      chatService.off('message', handleNewMessage);
      chatService.off('message-history', handleMessageHistory);
      chatService.off('typing', handleUserTyping);
      chatService.off('stop-typing', handleUserStoppedTyping);

      socket.off('new-message', handleNewMessage);
      socket.off('message-history', handleMessageHistory);
      socket.off('message-deleted', handleMessageDeleted);
      socket.off('user-typing', handleUserTyping);
      socket.off('user-stopped-typing', handleUserStoppedTyping);
      socket.off('message-reaction', handleMessageReaction);

      // Leave room when component unmounts
      chatService.leaveRoom(conversation.id);
    };
  }, [socket, conversation, user, messages]);

  // Channel fetching is now handled by the ViewModel

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchEncryptionKey = async () => {
    try {
      const response = await api.get('/encryption/key');
      const key = response.data.data?.key || response.data.key;
      setEncryptionKey(key);
    } catch (error) {
      console.error('Failed to fetch encryption key:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e: React.FormEvent, content?: string, type: string = 'text') => {
    e.preventDefault();
    if (!socket) return;

    const messageContent = content || newMessage.trim();
    if (!messageContent && type === 'text') return;

    let finalContent = messageContent;
    
    // Encrypt message if encryption is enabled
    if (encryptionEnabled && encryptionKey && type === 'text') {
      try {
        finalContent = encryptMessage(finalContent, encryptionKey);
      } catch (error) {
        console.error('Encryption error:', error);
      }
    }

    // Send via chat service (handles offline queuing)
    chatService.sendMessage(conversation.id, finalContent, type);
    
    // Also send via socket for backward compatibility
    if (socket) {
      socket.emit('send-message', {
        roomId: conversation.id,
        content: finalContent,
        type,
        expiresIn: disappearingMode ? expireTime : undefined,
        encrypted: encryptionEnabled
      });
    }

    if (type === 'text') {
      setNewMessage('');
    }
    setIsTyping(false);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    socket.emit('stop-typing', { roomId: conversation.id });
  };

  const handleEmojiSelect = (emoji: string) => {
    setNewMessage(prev => prev + emoji);
    dispatch(setEmojiPicker(false));
  };

  const handleFileSelect = async (file: File) => {
    setUploadingFile(true);
    try {
      let fileUrl: string;
      let messageType: string;

      if (file.type.startsWith('image/')) {
        fileUrl = await uploadToCloudinary(file);
        messageType = 'image';
      } else if (file.type.startsWith('video/')) {
        fileUrl = await uploadVideoToCloudinary(file);
        messageType = 'video';
      } else {
        // For other files, upload to server
        const formData = new FormData();
        formData.append('file', file);
        const response = await api.post('/message/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        fileUrl = response.data.url;
        messageType = 'file';
      }

      // Send file message
      await handleSendMessage(
        { preventDefault: () => {} } as React.FormEvent,
        fileUrl,
        messageType
      );
    } catch (error: any) {
      console.error('File upload error:', error);
      alert('Failed to upload file. Please try again.');
    } finally {
      setUploadingFile(false);
      dispatch(setFilePicker(false));
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);

    if (!socket) return;

    if (!isTyping) {
      setIsTyping(true);
      chatService.sendTyping(conversation.id);
      if (socket) {
        socket.emit('typing', { roomId: conversation.id });
      }
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      chatService.stopTyping(conversation.id);
      if (socket) {
        socket.emit('stop-typing', { roomId: conversation.id });
      }
    }, 1000);
  };

  const getTimeRemaining = (expiresAt?: string): number | null => {
    if (!expiresAt) return null;
    const now = new Date().getTime();
    const expire = new Date(expiresAt).getTime();
    const remaining = Math.max(0, Math.floor((expire - now) / 1000));
    return remaining > 0 ? remaining : null;
  };

  const handleReactionClick = (messageId: string, reactionType: ReactionType) => {
    if (!socket) return;
    socket.emit('message-reaction', { messageId, reactionType });
  };

  const handleCameraCapture = async (file: File, type: 'photo' | 'video') => {
    setUploadingFile(true);
    setShowCamera(false);
    try {
      let fileUrl: string;
      let messageType: string;
      if (type === 'photo') {
        fileUrl = await uploadToCloudinary(file);
        messageType = 'image';
      } else {
        fileUrl = await uploadVideoToCloudinary(file);
        messageType = 'video';
      }
      await handleSendMessage(
        { preventDefault: () => {} } as React.FormEvent,
        fileUrl,
        messageType
      );
    } catch (error: unknown) {
      console.error('Camera capture upload error:', error);
      alert('Failed to send. Please try again.');
    } finally {
      setUploadingFile(false);
    }
  };

  return (
    <div className="chat-window">
      <MessageTopBar
        participant={conversation.participant}
        channelId={conversation.id}
        onVideoCall={() => setShowVideoCall(true)}
        onVoiceCall={() => {
          // Voice call functionality can be added here
          logger.chat('voice-call-requested', { participantId: conversation.participant.id });
        }}
        onMenuClick={() => {
          // Menu functionality can be added here
          logger.chat('menu-opened', { participantId: conversation.participant.id });
        }}
      />

      <div className="messages-container">
        {messageViewModel.isLoading ? (
          <div className="no-messages">
            <WhatsAppLoadingIndicator size={40} />
            <p>Loading messages...</p>
          </div>
        ) : messageViewModel.isError ? (
          <div className="no-messages">
            <WhatsAppError
              message={messageViewModel.error || 'Failed to load messages'}
              fillSize={false}
            />
          </div>
        ) : messages.length === 0 ? (
          <div className="no-messages">
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              isOwn={message.userId === user?.id}
              timeRemaining={getTimeRemaining(message.expiresAt)}
              encryptionKey={encryptionKey}
              currentUserId={user?.id}
              onReactionClick={handleReactionClick}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={(e) => handleSendMessage(e)} className="message-input-container">
        <div className="flex items-center gap-2 bg-white p-2 rounded-lg">
          <button
            type="button"
            onClick={() => dispatch(setEmojiPicker(!showEmojiPicker))}
            className="p-2 text-gray-600 hover:text-whatsapp-green transition-colors"
            title="Emoji"
          >
            <FiSmile className="w-5 h-5" />
          </button>
          
          <button
            type="button"
            onClick={() => setShowCamera(true)}
            className="p-2 text-gray-600 hover:text-whatsapp-green transition-colors"
            disabled={uploadingFile}
            title="Camera"
          >
            <FiCamera className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => dispatch(setFilePicker(!showFilePicker))}
            className="p-2 text-gray-600 hover:text-whatsapp-green transition-colors"
            disabled={uploadingFile}
            title="Attach file"
          >
            <FiPaperclip className="w-5 h-5" />
          </button>

          <input
            type="text"
            value={newMessage}
            onChange={handleInputChange}
            placeholder={
              disappearingMode
                ? `Type a message (disappears in ${expireTime}s)...`
                : 'Type a message...'
            }
            className="flex-1 px-4 py-2 border-none outline-none bg-transparent"
          />
          
          <button
            type="submit"
            className="p-2 bg-whatsapp-green text-white rounded-full hover:bg-whatsapp-green-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!newMessage.trim() || uploadingFile}
          >
            <FiSend className="w-5 h-5" />
          </button>
        </div>
      </form>

      {showEmojiPicker && (
        <EmojiPicker
          onEmojiSelect={handleEmojiSelect}
          onClose={() => dispatch(setEmojiPicker(false))}
        />
      )}

      {showFilePicker && (
        <FilePicker
          onFileSelect={handleFileSelect}
          onClose={() => dispatch(setFilePicker(false))}
        />
      )}
      {showCamera && (
        <Camera
          onCapture={handleCameraCapture}
          onClose={() => setShowCamera(false)}
          mode="both"
        />
      )}
    </div>
  );
};

export default ChatWindow;
