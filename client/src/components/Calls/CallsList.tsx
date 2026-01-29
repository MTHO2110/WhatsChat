import React, { useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useAppSelector, useAppDispatch } from '../../store/hooks';
import { setCallHistory, setLoading, setError } from '../../store/slices/callsSlice';
import {
  selectCallHistory,
  selectCallListLoading,
  selectCallListError,
} from '../../store/selectors';
import { WhatsAppLoadingColumn, WhatsAppError } from '../../designsystem';
import api from '../../services/api';
import CallHistoryItem from './CallHistoryItem';
import './Calls.css';

const CallsList: React.FC = () => {
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const callHistory = useAppSelector(selectCallHistory);
  const loading = useAppSelector(selectCallListLoading);
  const error = useAppSelector(selectCallListError);

  useEffect(() => {
    fetchCallHistory();
  }, []);

  const fetchCallHistory = async () => {
    try {
      dispatch(setLoading());
      const response = await api.get('/calls');
      if (response.data.success) {
        dispatch(setCallHistory(response.data.data || []));
      }
    } catch (err: any) {
      dispatch(setError(err.response?.data?.error || 'Failed to load call history'));
      console.error('Failed to fetch call history:', err);
    }
  };

  if (loading) {
    return (
      <div className="calls-container">
        <WhatsAppLoadingColumn itemCount={10} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="calls-container">
        <WhatsAppError message={error} fillSize />
        <button onClick={fetchCallHistory} className="retry-button">
          Retry
        </button>
      </div>
    );
  }

  if (callHistory.length === 0) {
    return (
      <div className="calls-container">
        <div className="calls-empty">
          <p>No call history</p>
          <p className="calls-empty-hint">Start a call to see it here</p>
        </div>
      </div>
    );
  }

  return (
    <div className="calls-container">
      <div className="calls-list">
        {callHistory.map((item) => (
          <CallHistoryItem
            key={item.userId}
            callHistoryItem={item}
            currentUserId={user?.id || ''}
            onClick={() => {
              // Trigger custom event to show call details
              window.dispatchEvent(new CustomEvent('showCallDetails', { detail: { userId: item.userId } }));
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default CallsList;
