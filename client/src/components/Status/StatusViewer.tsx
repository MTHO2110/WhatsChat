import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import logger from '../../utils/logger';
import { FiX, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import './StatusViewer.css';

interface Status {
  id: string;
  userId: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  createdAt: string;
  expiresAt: string;
  displayName?: string;
  isOwn?: boolean;
  viewCount?: number;
  hasViewed?: boolean;
}

interface StatusGroup {
  userId: string;
  displayName: string;
  profilePicture?: string;
  statuses: Status[];
  latestStatus: Status;
  isOwn: boolean;
}

interface StatusViewerProps {
  statusGroup: StatusGroup;
  onClose: () => void;
}

const StatusViewer: React.FC<StatusViewerProps> = ({ statusGroup, onClose }) => {
  const { user } = useAuth();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const currentStatus = statusGroup.statuses[currentIndex];

  useEffect(() => {
    if (currentStatus && !currentStatus.isOwn) {
      markAsViewed(currentStatus.id);
    }
  }, [currentStatus]);

  useEffect(() => {
    if (currentStatus && currentStatus.mediaType === 'image' && !isPaused) {
      startProgressTimer();
    }
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, [currentIndex, currentStatus, isPaused]);

  const markAsViewed = async (statusId: string) => {
    try {
      await api.post(`/status/${statusId}/view`);
      logger.chat('status-viewed', { statusId });
    } catch (error) {
      logger.error('Failed to mark status as viewed', error);
    }
  };

  const startProgressTimer = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    setProgress(0);
    const duration = 5000; // 5 seconds per status
    const interval = 100; // Update every 100ms
    let elapsed = 0;

    progressIntervalRef.current = setInterval(() => {
      if (!isPaused) {
        elapsed += interval;
        const newProgress = Math.min((elapsed / duration) * 100, 100);
        setProgress(newProgress);

        if (newProgress >= 100) {
          handleNext();
        }
      }
    }, interval);
  };

  const handleNext = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }
    if (currentIndex < statusGroup.statuses.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setProgress(0);
    }
  };

  const handleVideoEnd = () => {
    handleNext();
  };

  const handleVideoPlay = () => {
    setIsPaused(false);
  };

  const handleVideoPause = () => {
    setIsPaused(true);
  };

  if (!currentStatus) {
    return null;
  }

  const mediaUrl = currentStatus.mediaUrl.startsWith('http')
    ? currentStatus.mediaUrl
    : `http://localhost:5001${currentStatus.mediaUrl}`;

  return (
    <div className="status-viewer-overlay" onClick={onClose}>
      <div className="status-viewer-content" onClick={(e) => e.stopPropagation()}>
        {/* Progress bars for all statuses */}
        <div className="status-progress-container">
          {statusGroup.statuses.map((_, index) => (
            <div key={index} className="status-progress-bar">
              <div
                className={`status-progress-fill ${
                  index < currentIndex ? 'completed' : ''
                } ${index === currentIndex ? 'active' : ''}`}
                style={{
                  width: index === currentIndex ? `${progress}%` : index < currentIndex ? '100%' : '0%',
                }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="status-viewer-header">
          <div className="status-viewer-user-info">
            <div className="status-viewer-avatar">
              {statusGroup.profilePicture ? (
                <img src={statusGroup.profilePicture} alt={statusGroup.displayName} />
              ) : (
                statusGroup.displayName.charAt(0).toUpperCase()
              )}
            </div>
            <div className="status-viewer-user-details">
              <div className="status-viewer-name">{statusGroup.displayName}</div>
              <div className="status-viewer-time">
                {formatTime(currentStatus.createdAt)}
              </div>
            </div>
          </div>
          <button className="status-viewer-close" onClick={onClose}>
            <FiX />
          </button>
        </div>

        {/* Media */}
        <div className="status-viewer-media" onClick={() => setIsPaused(!isPaused)}>
          {currentStatus.mediaType === 'image' ? (
            <img src={mediaUrl} alt="Status" />
          ) : (
            <video
              ref={videoRef}
              src={mediaUrl}
              autoPlay
              onEnded={handleVideoEnd}
              onPlay={handleVideoPlay}
              onPause={handleVideoPause}
              onClick={(e) => {
                e.stopPropagation();
                if (videoRef.current) {
                  if (videoRef.current.paused) {
                    videoRef.current.play();
                  } else {
                    videoRef.current.pause();
                  }
                }
              }}
            />
          )}
        </div>

        {/* Navigation */}
        <div className="status-viewer-navigation">
          <button
            className="status-nav-button prev"
            onClick={handlePrev}
            disabled={currentIndex === 0}
          >
            <FiChevronLeft />
          </button>
          <button
            className="status-nav-button next"
            onClick={handleNext}
            disabled={currentIndex === statusGroup.statuses.length - 1}
          >
            <FiChevronRight />
          </button>
        </div>

        {/* Status counter */}
        <div className="status-counter">
          {currentIndex + 1} / {statusGroup.statuses.length}
        </div>
      </div>
    </div>
  );
};

function formatTime(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return date.toLocaleDateString();
}

export default StatusViewer;
