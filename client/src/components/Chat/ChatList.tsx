import React, { useState } from 'react';
import { FaEdit, FaSearch, FaComment, FaTimes } from 'react-icons/fa';
import type { User } from '../../types';
import { WhatsAppLoadingColumn } from '../../designsystem';
import './ChatList.css';

interface Conversation {
  id: string;
  participant: User;
  lastMessage?: string;
  lastMessageTime?: string;
}

interface ChatListProps {
  conversations: Conversation[];
  users: User[];
  selectedConversation: Conversation | null;
  onSelectConversation: (conversation: Conversation) => void;
  onNewConversation: (user: User) => void;
  loading: boolean;
}

const ChatList: React.FC<ChatListProps> = ({
  conversations,
  users,
  selectedConversation,
  onSelectConversation,
  onNewConversation,
  loading,
}) => {
  const [showNewChat, setShowNewChat] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredUsers = users.filter(user => {
    const query = searchQuery.toLowerCase();
    return (
      user.displayName?.toLowerCase().includes(query) ||
      user.username?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query) ||
      user.phoneNumber?.toLowerCase().includes(query) ||
      user.phoneNumber?.replace(/\D/g, '').includes(query.replace(/\D/g, ''))
    );
  });

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  if (loading) {
    return (
      <div className="chat-list">
        <WhatsAppLoadingColumn itemCount={10} />
      </div>
    );
  }

  return (
    <div className="chat-list">
      <div className="chat-list-header">
        <div className="chat-search-container">
          <FaSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search or start new chat"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="chat-search"
          />
          {searchQuery && (
            <button
              className="clear-search"
              onClick={() => setSearchQuery('')}
              title="Clear search"
            >
              <FaTimes />
            </button>
          )}
        </div>
      </div>

      {(showNewChat || searchQuery) && (
        <div className="new-chat-panel">
          <div className="new-chat-header">
            <h3>{searchQuery ? 'Search Results' : 'New Chat'}</h3>
            <button onClick={() => { setShowNewChat(false); setSearchQuery(''); }}>
              <FaTimes />
            </button>
          </div>
          <div className="user-list">
            {filteredUsers.length > 0 ? (
              filteredUsers.map((user) => (
                <div
                  key={user.id}
                  className="user-item"
                  onClick={() => {
                    onNewConversation(user);
                    setShowNewChat(false);
                    setSearchQuery('');
                  }}
                >
                  <div className="user-avatar-small">
                    {user.profilePicture ? (
                      <img src={user.profilePicture} alt={user.displayName} />
                    ) : (
                      user.displayName.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="user-details">
                    <div className="user-name-small">{user.displayName}</div>
                    <div className="user-username">
                      {user.about || user.phoneNumber || user.email || user.username}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="no-users">No users found</div>
            )}
          </div>
        </div>
      )}

      <div className="conversations-list">
        {conversations.length > 0 ? (
          conversations.map((conversation) => (
            <div
              key={conversation.id}
              className={`conversation-item ${
                selectedConversation?.id === conversation.id ? 'active' : ''
              }`}
              onClick={() => onSelectConversation(conversation)}
            >
              <div className="conversation-avatar">
                {conversation.participant.profilePicture ? (
                  <img 
                    src={conversation.participant.profilePicture} 
                    alt={conversation.participant.displayName} 
                  />
                ) : (
                  conversation.participant.displayName.charAt(0).toUpperCase()
                )}
              </div>
              <div className="conversation-info">
                <div className="conversation-header">
                  <div className="conversation-name">
                    {conversation.participant.displayName}
                  </div>
                  {conversation.lastMessageTime && (
                    <div className="conversation-time">
                      {formatTime(conversation.lastMessageTime)}
                    </div>
                  )}
                </div>
                {conversation.lastMessage && (
                  <div className="conversation-preview">
                    <span className="conversation-message">{conversation.lastMessage}</span>
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="no-conversations">
            <p>No conversations yet</p>
            <p className="hint">Start a new chat to begin!</p>
          </div>
        )}
      </div>
      
      {/* Floating Action Button for New Chat */}
      <button
        className="fab-new-chat"
        onClick={() => setShowNewChat(true)}
        title="New Chat"
      >
        <FaComment />
      </button>
    </div>
  );
};

export default ChatList;
