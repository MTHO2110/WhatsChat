import React from 'react';
import type { CallHistoryUser } from '../../store/slices/callsSlice';
import { WhatsAppIcons } from '../../designsystem';
import './Calls.css';

interface CallHistoryItemProps {
  callHistoryItem: CallHistoryUser;
  currentUserId: string;
  onClick: () => void;
}

const CallHistoryItem: React.FC<CallHistoryItemProps> = ({
  callHistoryItem,
  onClick,
}) => {
  const { user, lastCall, callCount } = callHistoryItem;
  const isOutgoing = lastCall.direction === 'outgoing';
  const isMissed = lastCall.status === 'missed';
  const CallIcon = lastCall.type === 'video' ? WhatsAppIcons.Video : WhatsAppIcons.Call;

  const formatDuration = (seconds: number) => {
    if (seconds <= 0) return '';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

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
    <button type="button" className="call-history-item" onClick={onClick}>
      <div className="call-history-avatar">
        {user.displayName?.charAt(0).toUpperCase() || '?'}
      </div>
      <div className="call-history-details">
        <span className="call-history-name">{user.displayName || 'Unknown'}</span>
        <span className={`call-history-meta ${isMissed ? 'missed' : ''}`}>
          <CallIcon size={14} />
          {isOutgoing ? 'Outgoing' : 'Incoming'}
          {lastCall.status === 'answered' && lastCall.duration > 0 && ` • ${formatDuration(lastCall.duration)}`}
          {isMissed && ' • Missed'}
          {' • '}
          {formatTime(lastCall.createdAt)}
        </span>
      </div>
      {callCount > 1 && <span className="call-history-count">{callCount}</span>}
    </button>
  );
};

export default CallHistoryItem;
