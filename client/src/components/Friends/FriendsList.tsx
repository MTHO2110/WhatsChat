import React, { useState, useEffect } from 'react';
import type { User } from '../../types';
import { WhatsAppLoadingColumn } from '../../designsystem';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import './FriendsList.css';

const FriendsList: React.FC = () => {
  const { user } = useAuth();
  const [friends, setFriends] = useState<User[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFriends();
    fetchAllUsers();
  }, []);

  const fetchFriends = async () => {
    try {
      const response = await api.get('/friends');
      setFriends(response.data);
    } catch (error) {
      console.error('Failed to fetch friends:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllUsers = async () => {
    try {
      const response = await api.get('/user');
      setAllUsers(response.data.data || response.data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const handleSendFriendRequest = async (userId: string) => {
    try {
      await api.post('/friends/request', { userId });
      fetchAllUsers();
      alert('Friend request sent!');
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to send friend request');
    }
  };

  const handleAcceptRequest = async (userId: string) => {
    try {
      await api.post('/friends/accept', { userId });
      fetchFriends();
      fetchAllUsers();
      alert('Friend request accepted!');
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to accept request');
    }
  };

  const filteredUsers = allUsers.filter(u => {
    const query = searchQuery.toLowerCase();
    return (
      u.displayName?.toLowerCase().includes(query) ||
      u.username?.toLowerCase().includes(query) ||
      u.email?.toLowerCase().includes(query) ||
      u.phoneNumber?.toLowerCase().includes(query) ||
      u.phoneNumber?.replace(/\D/g, '').includes(query.replace(/\D/g, ''))
    );
  });

  if (loading) {
    return (
      <div className="friends-container">
        <WhatsAppLoadingColumn itemCount={10} />
      </div>
    );
  }

  return (
    <div className="friends-container">
      <div className="friends-header">
        <h2>Friends</h2>
        <button
          className="add-friend-button"
          onClick={() => setShowAddFriend(!showAddFriend)}
        >
          + Add Friend
        </button>
      </div>

      {showAddFriend && (
        <div className="add-friend-panel">
          <input
            type="text"
            placeholder="Search by name, username, email, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          <div className="users-list">
            {filteredUsers.map((userItem) => (
              <div key={userItem.id} className="user-item">
                <div className="user-info">
                  <div className="user-avatar-small">
                    {userItem.displayName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="user-name">{userItem.displayName}</div>
                    <div className="user-username">
                      {userItem.username && `@${userItem.username}`}
                      {userItem.email && ` • ${userItem.email}`}
                      {userItem.phoneNumber && ` • ${userItem.phoneNumber}`}
                    </div>
                  </div>
                </div>
                {userItem.isFriend ? (
                  <span className="friend-badge">Friend</span>
                ) : userItem.hasPendingRequest ? (
                  <button
                    className="accept-button"
                    onClick={() => handleAcceptRequest(userItem.id)}
                  >
                    Accept
                  </button>
                ) : (
                  <button
                    className="request-button"
                    onClick={() => handleSendFriendRequest(userItem.id)}
                  >
                    Add
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="friends-list">
        {friends.length === 0 ? (
          <div className="no-friends">No friends yet. Add some friends to get started!</div>
        ) : (
          friends.map((friend) => (
            <div key={friend.id} className="friend-item">
              <div className="user-avatar-small">
                {friend.displayName.charAt(0).toUpperCase()}
              </div>
              <div className="friend-info">
                <div className="friend-name">{friend.displayName}</div>
                <div className="friend-status">
                  {friend.isOnline ? '🟢 Online' : '⚫ Offline'}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default FriendsList;
