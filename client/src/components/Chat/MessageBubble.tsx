import React, { useState, useEffect } from 'react';
import { decryptMessage } from '../../utils/encryption';
import MessageReactions from './MessageReactions';
import { ReactionType, Reaction } from '../../services/reactionService';
import './MessageBubble.css';

interface Message {
  id: string;
  userId: string;
  displayName: string;
  content: string;
  type: string;
  timestamp: string;
  expiresIn?: number;
  expiresAt?: string;
  reactions?: Record<ReactionType, Reaction[]>;
}

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  timeRemaining: number | null;
  encryptionKey?: string | null;
  currentUserId?: string;
  onReactionClick?: (messageId: string, reactionType: ReactionType) => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ 
  message, 
  isOwn, 
  timeRemaining, 
  encryptionKey,
  currentUserId,
  onReactionClick 
}) => {
  const [countdown, setCountdown] = useState<number | null>(timeRemaining);
  const [decryptedContent, setDecryptedContent] = useState<string>(message.content);

  useEffect(() => {
    // Try to decrypt if message appears encrypted and we have a key
    if (encryptionKey && message.content && !message.content.includes(' ')) {
      try {
        const decrypted = decryptMessage(message.content, encryptionKey);
        if (decrypted && decrypted !== message.content) {
          setDecryptedContent(decrypted);
        }
      } catch (error) {
        // If decryption fails, use original content
        setDecryptedContent(message.content);
      }
    }
  }, [message.content, encryptionKey]);

  useEffect(() => {
    if (timeRemaining === null) {
      setCountdown(null);
      return;
    }

    setCountdown(timeRemaining);

    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timeRemaining]);

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className={`message-bubble ${isOwn ? 'own' : 'other'}`}>
      {!isOwn && (
        <div className="message-sender">{message.displayName}</div>
      )}
      <div className={`bubble-content ${isOwn ? 'own-bubble' : 'other-bubble'}`}>
        {message.type === 'image' ? (
          <img 
            src={decryptedContent} 
            alt="Shared image" 
            className="max-w-xs rounded-lg mb-1"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://via.placeholder.com/300x200?text=Image+not+found';
            }}
          />
        ) : message.type === 'video' ? (
          <video 
            src={decryptedContent} 
            controls 
            className="max-w-xs rounded-lg mb-1"
          />
        ) : message.type === 'file' ? (
          <div className="flex items-center gap-2 p-2 bg-gray-100 rounded">
            <span>📎</span>
            <a 
              href={decryptedContent} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              Download File
            </a>
          </div>
        ) : (
          <div className="message-text">{decryptedContent}</div>
        )}
        <div className="message-footer">
          <span className="message-time">{formatTime(message.timestamp)}</span>
          {countdown !== null && countdown > 0 && (
            <span className="expire-countdown">💨 {countdown}s</span>
          )}
        </div>
      </div>
      {message.reactions && Object.keys(message.reactions).length > 0 && currentUserId && onReactionClick && (
        <MessageReactions
          messageId={message.id}
          reactions={message.reactions}
          currentUserId={currentUserId}
          onReactionClick={onReactionClick}
        />
      )}
      {(!message.reactions || Object.keys(message.reactions).length === 0) && currentUserId && onReactionClick && (
        <MessageReactions
          messageId={message.id}
          reactions={{} as Record<ReactionType, Reaction[]>}
          currentUserId={currentUserId}
          onReactionClick={onReactionClick}
        />
      )}
    </div>
  );
};

export default MessageBubble;
