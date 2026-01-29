import React, { useState, useRef, useEffect } from 'react';
import {
  ReactionType,
  Reaction,
  REACTION_EMOJI,
  REACTION_TYPES,
} from '../../services/reactionService';
import './MessageReactions.css';

interface MessageReactionsProps {
  messageId: string;
  reactions: Record<ReactionType, Reaction[]>;
  currentUserId?: string;
  onReactionClick?: (messageId: string, reactionType: ReactionType) => void;
}

const MessageReactions: React.FC<MessageReactionsProps> = ({
  messageId,
  reactions,
  currentUserId,
  onReactionClick,
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowPicker(false);
      }
    };
    if (showPicker) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showPicker]);

  const handleReactionSelect = (type: ReactionType) => {
    onReactionClick?.(messageId, type);
    setShowPicker(false);
  };

  const hasReactions =
    reactions &&
    Object.keys(reactions).length > 0 &&
    Object.values(reactions).some((arr) => arr && arr.length > 0);

  return (
    <div className="message-reactions-container" ref={pickerRef}>
      {showPicker && (
        <div className="reaction-picker">
          {REACTION_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              className="reaction-option"
              onClick={() => handleReactionSelect(type)}
              title={type}
              aria-label={`React with ${type}`}
            >
              <span className="reaction-emoji">{REACTION_EMOJI[type]}</span>
            </button>
          ))}
        </div>
      )}
      {hasReactions && (
        <div className="reactions-list">
          {(Object.entries(reactions) as [ReactionType, Reaction[]][]).map(
            ([type, list]) => {
              if (!list || list.length === 0) return null;
              const isCurrentUser = currentUserId
                ? list.some((r) => r.userId === currentUserId)
                : false;
              return (
                <button
                  key={type}
                  type="button"
                  className={`reaction-bubble ${isCurrentUser ? 'user-reaction' : ''}`}
                  onClick={() => onReactionClick?.(messageId, type)}
                  title={list.map((r) => r.displayName || r.userId).join(', ')}
                >
                  <span className="reaction-emoji">{REACTION_EMOJI[type]}</span>
                  {list.length > 1 && (
                    <span className="reaction-count">{list.length}</span>
                  )}
                </button>
              );
            }
          )}
        </div>
      )}
      {onReactionClick && (
        <button
          type="button"
          className="add-reaction-button"
          onClick={() => setShowPicker((prev) => !prev)}
          aria-label="Add reaction"
          title="Add reaction"
        >
          <span className="add-reaction-icon">+</span>
        </button>
      )}
    </div>
  );
};

export default MessageReactions;
