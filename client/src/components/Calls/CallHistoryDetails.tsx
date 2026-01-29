import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import type { User } from '../../types';
import { WhatsAppLoadingIndicator, WhatsAppError } from '../../designsystem';
import './Calls.css';

interface CallHistoryDetailsProps {
  userId: string;
  onBack: () => void;
}

const CallHistoryDetails: React.FC<CallHistoryDetailsProps> = ({ userId, onBack }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/user/${userId}`);
        const data = response.data.data || response.data;
        setUser(data);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load user');
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [userId]);

  if (loading) {
    return (
      <div className="calls-container">
        <div className="call-history-details-header">
          <button type="button" className="back-button" onClick={onBack} aria-label="Back">
            ← Back
          </button>
        </div>
        <WhatsAppLoadingIndicator size={40} />
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="calls-container">
        <div className="call-history-details-header">
          <button type="button" className="back-button" onClick={onBack} aria-label="Back">
            ← Back
          </button>
        </div>
        <WhatsAppError message={error || 'User not found'} />
      </div>
    );
  }

  return (
    <div className="calls-container">
      <div className="call-history-details-header">
        <button type="button" className="back-button" onClick={onBack} aria-label="Back">
          ← Back
        </button>
        <h3>Call details</h3>
      </div>
      <div className="call-history-details-content">
        <div className="call-detail-avatar">
          {user.displayName?.charAt(0).toUpperCase() || '?'}
        </div>
        <p className="call-detail-name">{user.displayName || 'Unknown'}</p>
        {user.phoneNumber && <p className="call-detail-phone">{user.phoneNumber}</p>}
        <p className="call-detail-hint">Call history with this user will appear here.</p>
      </div>
    </div>
  );
};

export default CallHistoryDetails;
