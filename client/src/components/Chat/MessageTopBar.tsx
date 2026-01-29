import React from 'react';
import { FiVideo, FiPhone, FiMoreVertical, FiArrowLeft } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import type { User } from '../../types';
import { profilePath } from '../../navigation/routes';
import { useMessageViewModel } from '../../hooks/useMessageViewModel';
import { WhatsAppLoadingIndicator } from '../../designsystem';
import chatService from '../../services/chatService';
import logger from '../../utils/logger';
import './MessageTopBar.css';

interface MessageTopBarProps {
  participant: User;
  channelId?: string;
  onVideoCall?: () => void;
  onVoiceCall?: () => void;
  onMenuClick?: () => void;
  showBackButton?: boolean;
  onBack?: () => void;
}

const MessageTopBar: React.FC<MessageTopBarProps> = ({
  participant,
  channelId,
  onVideoCall,
  onVoiceCall,
  onMenuClick,
  showBackButton = false,
  onBack,
}) => {
  const navigate = useNavigate();

  // Get ViewModel state (similar to Android's messageUiState). Hook must be called unconditionally.
  const messageViewModel = useMessageViewModel(channelId ?? '');

  const handleVideoCall = () => {
    logger.chat('video-call-initiated', { participantId: participant.id });
    if (onVideoCall) {
      onVideoCall();
    }
  };

  const handleVoiceCall = () => {
    logger.chat('voice-call-initiated', { participantId: participant.id });
    if (onVoiceCall) {
      onVoiceCall();
    }
  };

  const handleMenuClick = () => {
    if (onMenuClick) {
      onMenuClick();
    }
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate(-1);
    }
  };

  // Show loading state (similar to WhatsAppMessageUiState.Loading in Android)
  const isLoading = channelId ? messageViewModel.isLoading : false;
  
  // Get user info from ViewModel if available, otherwise use participant prop
  const displayName = participant.displayName;
  const profilePicture = participant.profilePicture;
  const status = participant.about || participant.phoneNumber || 'Online';

  return (
    <div className="message-top-bar">
      {showBackButton && (
        <button className="back-button" onClick={handleBack} title="Back">
          <FiArrowLeft />
        </button>
      )}

      <div className="participant-info" onClick={() => navigate(profilePath(participant.id))}>
        {isLoading ? (
          <WhatsAppLoadingIndicator size={28} />
        ) : (
          <>
            <div className="participant-avatar">
              {profilePicture ? (
                <img src={profilePicture} alt={displayName} />
              ) : (
                displayName.charAt(0).toUpperCase()
              )}
            </div>
            <div className="participant-details">
              <div className="participant-name">{displayName}</div>
              <div className="participant-status">{status}</div>
            </div>
          </>
        )}
      </div>

      <div className="top-bar-actions">
        {onVideoCall && (
          <button
            className="action-button"
            onClick={handleVideoCall}
            title="Video Call"
            disabled={isLoading}
          >
            <FiVideo />
          </button>
        )}
        {onVoiceCall && (
          <button
            className="action-button"
            onClick={handleVoiceCall}
            title="Voice Call"
            disabled={isLoading}
          >
            <FiPhone />
          </button>
        )}
        {onMenuClick && (
          <button
            className="action-button"
            onClick={handleMenuClick}
            title="More Options"
            disabled={isLoading}
          >
            <FiMoreVertical />
          </button>
        )}
      </div>
    </div>
  );
};

export default MessageTopBar;
