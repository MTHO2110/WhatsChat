import React, { useState } from 'react';
import { useAppSelector, useAppDispatch } from '../../store/hooks';
import { addConversation, setActiveConversation } from '../../store/slices/chatSlice';
import api from '../../services/api';
import { FiUsers, FiPlus, FiX } from 'react-icons/fi';

const GroupChat: React.FC = () => {
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { user } = useAppSelector((state) => state.auth);
  const users = useAppSelector((state) => state.chat.conversations);
  const dispatch = useAppDispatch();

  const handleCreateGroup = async () => {
    if (!groupName.trim() || selectedUsers.length < 2) {
      setError('Group name and at least 2 members are required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // In a real implementation, you'd have a groups API endpoint
      // For now, we'll create a group conversation
      const groupId = `group-${Date.now()}`;
      
      const newGroup = {
        id: groupId,
        isGroup: true,
        groupName: groupName.trim(),
        participants: [...selectedUsers, user?.id].filter(Boolean),
      };

      dispatch(addConversation(newGroup));
      dispatch(setActiveConversation(newGroup));
      setShowCreateGroup(false);
      setGroupName('');
      setSelectedUsers([]);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create group');
    } finally {
      setLoading(false);
    }
  };

  const toggleUserSelection = (userId: string) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
    } else {
      setSelectedUsers([...selectedUsers, userId]);
    }
  };

  return (
    <div className="p-4">
      <button
        onClick={() => setShowCreateGroup(true)}
        className="w-full bg-whatsapp-green text-white py-3 px-4 rounded-lg flex items-center justify-center gap-2 hover:bg-whatsapp-green-dark transition-colors"
      >
        <FiPlus className="w-5 h-5" />
        Create New Group
      </button>

      {showCreateGroup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Create Group</h3>
              <button
                onClick={() => {
                  setShowCreateGroup(false);
                  setGroupName('');
                  setSelectedUsers([]);
                  setError('');
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <FiX className="w-6 h-6" />
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Group Name
              </label>
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Enter group name"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-whatsapp-green focus:border-transparent"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Members ({selectedUsers.length} selected)
              </label>
              <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg">
                {users
                  .filter((u: any) => u.participant && u.participant.id !== user?.id)
                  .map((conversation: any) => (
                    <div
                      key={conversation.participant.id}
                      onClick={() => toggleUserSelection(conversation.participant.id)}
                      className={`p-3 cursor-pointer hover:bg-gray-50 flex items-center justify-between ${
                        selectedUsers.includes(conversation.participant.id)
                          ? 'bg-whatsapp-light-green'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-whatsapp-green text-white flex items-center justify-center">
                          {conversation.participant.displayName.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-gray-800">
                          {conversation.participant.displayName}
                        </span>
                      </div>
                      {selectedUsers.includes(conversation.participant.id) && (
                        <div className="w-5 h-5 rounded-full bg-whatsapp-green flex items-center justify-center">
                          <span className="text-white text-xs">✓</span>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>

            <button
              onClick={handleCreateGroup}
              disabled={loading || !groupName.trim() || selectedUsers.length < 2}
              className="w-full bg-whatsapp-green text-white py-3 px-4 rounded-lg hover:bg-whatsapp-green-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Creating...' : 'Create Group'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GroupChat;
