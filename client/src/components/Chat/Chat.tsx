import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import ChatList from './ChatList';
import ChatWindow from './ChatWindow';
import FriendsList from '../Friends/FriendsList';
import GroupChat from './GroupChat';
import StatusList from '../Status/StatusList';
import CallsList from '../Calls/CallsList';
import CallHistoryDetails from '../Calls/CallHistoryDetails';
import ThemeToggle from '../ThemeToggle/ThemeToggle';
import type { User } from '../../types';
import { ROUTES, TOP_LEVEL_TABS } from '../../navigation';
import type { TabKey } from '../../navigation';
import { WhatsAppIcons } from '../../designsystem';
import api from '../../services/api';
import './Chat.css';

interface Conversation {
  id: string;
  participant: User;
  lastMessage?: string;
  lastMessageTime?: string;
}

export interface ChatProps {
  /** Deep link: open this conversation (Android Messages.createRoute(channelId)). */
  initialChannelId?: string;
  /** Deep link: open call info for this user (Android CallInfo.createRoute(user)). */
  initialCallUserId?: string;
}

const Chat: React.FC<ChatProps> = ({ initialChannelId, initialCallUserId }) => {
  const { user } = useAuth();
  useSocket(); // required for SocketProvider context
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('chats');
  const [selectedCallUserId, setSelectedCallUserId] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Listen for call details navigation
  useEffect(() => {
    const handleShowCallDetails = (event: CustomEvent) => {
      setSelectedCallUserId(event.detail.userId);
    };

    window.addEventListener('showCallDetails', handleShowCallDetails as EventListener);
    return () => {
      window.removeEventListener('showCallDetails', handleShowCallDetails as EventListener);
    };
  }, []);

  useEffect(() => {
    fetchUsers();
  }, []);

  // Deep link: select conversation or call once when initialChannelId / initialCallUserId from URL
  const initialParamsApplied = React.useRef(false);
  useEffect(() => {
    if (loading || initialParamsApplied.current) return;
    if (initialChannelId) {
      const decoded = decodeURIComponent(initialChannelId);
      const conv = conversations.find((c) => c.id === decoded);
      if (conv) {
        setSelectedConversation(conv);
        setActiveTab('chats');
        initialParamsApplied.current = true;
      }
    }
    if (initialCallUserId) {
      setActiveTab('calls');
      setSelectedCallUserId(decodeURIComponent(initialCallUserId));
      initialParamsApplied.current = true;
    }
  }, [loading, initialChannelId, initialCallUserId, conversations]);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/user');
      const usersData = response.data.data || response.data;
      const allUsers = usersData.filter((u: User) => u.id !== user?.id);
      setUsers(allUsers);
      
      // Create conversations from users
      const userConversations: Conversation[] = allUsers.map((u: User) => ({
        id: `room-${[user?.id, u.id].sort().join('-')}`, // Create consistent room ID
        participant: u,
      }));
      setConversations(userConversations);
    } catch (error: any) {
      console.error('Failed to fetch users:', error);
      if (error.response?.status === 404) {
        console.error('API endpoint not found. Make sure the server is running on port 5001');
      } else if (error.response?.status === 401) {
        console.error('Unauthorized. Please login again.');
      } else if (error.code === 'ECONNREFUSED') {
        console.error('Cannot connect to server. Make sure the backend is running on http://localhost:5001');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelectConversation = (conversation: Conversation) => {
    setSelectedConversation(conversation);
  };

  const handleNewConversation = (targetUser: User) => {
    const roomId = `room-${[user?.id, targetUser.id].sort().join('-')}`;
    const existingConversation = conversations.find(c => c.id === roomId);
    
    if (existingConversation) {
      setSelectedConversation(existingConversation);
    } else {
      const newConversation: Conversation = {
        id: roomId,
        participant: targetUser,
      };
      setConversations([newConversation, ...conversations]);
      setSelectedConversation(newConversation);
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-sidebar">
        <div className="chat-header">
          <div className="header-title-row">
            <h1 className="app-title">WhatsChat</h1>
            <div className="header-actions">
              <button
                type="button"
                className="icon-button"
                title="Search"
                aria-label="Search"
                onClick={() => setShowSearch(true)}
              >
                <WhatsAppIcons.Search size={22} />
              </button>
              <ThemeToggle />
              <button
                type="button"
                className="icon-button"
                title="Menu"
                aria-label="Menu"
                onClick={() => navigate(ROUTES.PROFILE)}
              >
                <WhatsAppIcons.MoreVert size={22} />
              </button>
            </div>
          </div>
          <div
            className="user-info header-user"
            onClick={() => navigate(ROUTES.PROFILE)}
            onKeyDown={(e) => e.key === 'Enter' && navigate(ROUTES.PROFILE)}
            role="button"
            tabIndex={0}
            aria-label="Go to profile"
          >
            <div className="user-avatar">
              {user?.displayName?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="user-meta">
              <span className="user-name">{user?.displayName}</span>
              <span className="user-status">{user?.about || 'Online'}</span>
            </div>
          </div>
        </div>

        {showSearch && (
          <div className="search-overlay">
            <div className="search-overlay-header">
              <input
                type="search"
                placeholder="Search chats and people..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input"
                autoFocus
                aria-label="Search"
              />
              <button
                type="button"
                className="icon-button"
                title="Close search"
                aria-label="Close search"
                onClick={() => { setShowSearch(false); setSearchQuery(''); }}
              >
                <WhatsAppIcons.ArrowBack size={22} />
              </button>
            </div>
            <div className="search-results">
              {conversations
                .filter(
                  (c) =>
                    !searchQuery.trim() ||
                    c.participant.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    c.participant.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    c.participant.phoneNumber?.includes(searchQuery)
                )
                .slice(0, 20)
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="search-result-item"
                    onClick={() => {
                      setSelectedConversation(c);
                      setActiveTab('chats');
                      setShowSearch(false);
                      setSearchQuery('');
                    }}
                  >
                    <span className="search-result-avatar">
                      {c.participant.displayName?.charAt(0).toUpperCase() || '?'}
                    </span>
                    <span className="search-result-name">{c.participant.displayName || c.participant.email || 'Unknown'}</span>
                  </button>
                ))}
              {searchQuery.trim() && conversations.filter((c) =>
                c.participant.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                c.participant.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                c.participant.phoneNumber?.includes(searchQuery)
              ).length === 0 && (
                <p className="search-no-results">No results for &quot;{searchQuery}&quot;</p>
              )}
            </div>
          </div>
        )}

        <div className="tabs" role="tablist" aria-label="Main tabs">
          {TOP_LEVEL_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`tabpanel-${tab.key}`}
                id={`tab-${tab.key}`}
                className={`tab-button ${isActive ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.key)}
              >
                {Icon && <Icon size={18} className="tab-icon" />}
                <span className="tab-label">{tab.label}</span>
              </button>
            );
          })}
        </div>
        
        <div
          id={`tabpanel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
          className="tab-panel status-tab-content"
        >
          {activeTab === 'chats' && (
            <ChatList
              conversations={conversations}
              users={users}
              selectedConversation={selectedConversation}
              onSelectConversation={handleSelectConversation}
              onNewConversation={handleNewConversation}
              loading={loading}
            />
          )}
          {activeTab === 'friends' && <FriendsList />}
          {activeTab === 'groups' && <GroupChat />}
          {activeTab === 'calls' &&
            (selectedCallUserId ? (
              <CallHistoryDetails
                userId={selectedCallUserId}
                onBack={() => setSelectedCallUserId(null)}
              />
            ) : (
              <CallsList />
            ))}
          {activeTab === 'status' && <StatusList />}
        </div>
      </div>
      
      <div className="chat-main">
        {selectedConversation ? (
          <ChatWindow conversation={selectedConversation} />
        ) : (
          <div className="chat-placeholder">
            <div className="placeholder-content">
              <div className="placeholder-icon">💬</div>
              <h2>Welcome to WhatsChat</h2>
              <p>Select a conversation or start a new one to begin messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;
