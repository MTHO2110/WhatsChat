import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useAppSelector, useAppDispatch } from '../../store/hooks';
import {
  selectStatusGroups,
  selectStatusListLoading,
  selectStatusListError,
} from '../../store/selectors';
import { setStatusList, setStatusLoading, setStatusError } from '../../store/slices/statusSlice';
import type { StatusGroup, StatusItem } from '../../types';
import { WhatsAppLoadingColumn, WhatsAppError } from '../../designsystem';
import api from '../../services/api';
import StatusViewer from './StatusViewer';
import StatusUpload from './StatusUpload';
import './StatusList.css';

function buildGroupsFromFlatList(items: any[]): StatusGroup[] {
  const byUser = new Map<string, StatusItem[]>();
  for (const s of items) {
    const item: StatusItem = {
      id: s.id,
      userId: s.userId,
      mediaUrl: s.mediaUrl,
      mediaType: s.mediaType,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      displayName: s.displayName,
      isOwn: s.isOwn,
    };
    const list = byUser.get(s.userId) || [];
    list.push(item);
    byUser.set(s.userId, list);
  }
  const result: StatusGroup[] = [];
  byUser.forEach((statuses, userId) => {
    statuses.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const latestStatus = statuses[0];
    result.push({
      userId,
      displayName: latestStatus.displayName || 'Unknown',
      profilePicture: undefined,
      statuses,
      latestStatus,
      isOwn: !!latestStatus.isOwn,
    });
  });
  result.sort((a, b) => {
    if (a.isOwn) return -1;
    if (b.isOwn) return 1;
    return (
      new Date(b.latestStatus.createdAt).getTime() -
      new Date(a.latestStatus.createdAt).getTime()
    );
  });
  return result;
}

const StatusList: React.FC = () => {
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const groups = useAppSelector(selectStatusGroups);
  const loading = useAppSelector(selectStatusListLoading);
  const error = useAppSelector(selectStatusListError);
  const [viewingGroup, setViewingGroup] = useState<StatusGroup | null>(null);
  const [showUpload, setShowUpload] = useState(false);

  useEffect(() => {
    fetchStatuses();
  }, []);

  const fetchStatuses = async () => {
    try {
      dispatch(setStatusLoading());
      const response = await api.get('/status');
      const raw = response.data?.data ?? response.data ?? [];
      const list = Array.isArray(raw) ? raw : [];
      dispatch(setStatusList(buildGroupsFromFlatList(list)));
    } catch (err: any) {
      dispatch(
        setStatusError(err.response?.data?.error || 'Failed to load statuses')
      );
    }
  };

  const handleUploadSuccess = () => {
    setShowUpload(false);
    fetchStatuses();
  };

  if (loading) {
    return (
      <div className="status-list-container">
        <WhatsAppLoadingColumn itemCount={10} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="status-list-container">
        <WhatsAppError message={error} fillSize />
        <button type="button" onClick={fetchStatuses} className="status-list-retry">
          Retry
        </button>
      </div>
    );
  }

  const myStatus = groups.find((g) => g.isOwn);
  const recentUpdates = groups.filter((g) => !g.isOwn);

  return (
    <div className="status-list-container">
      <div className="status-list-content">
        {myStatus && (
          <div className="status-list-section">
            <div
              className="status-list-item status-list-item-mine"
              onClick={() => setViewingGroup(myStatus)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setViewingGroup(myStatus)}
            >
              <div className="status-list-avatar status-list-avatar-mine">
                {user?.displayName?.charAt(0).toUpperCase() || '?'}
              </div>
              <div className="status-list-info">
                <span className="status-list-name">My status</span>
                <span className="status-list-desc">Tap to add status update</span>
              </div>
            </div>
          </div>
        )}
        {recentUpdates.length > 0 && (
          <div className="status-list-section">
            <div className="status-list-section-title">Recent updates</div>
            {recentUpdates.map((group) => (
              <div
                key={group.userId}
                className="status-list-item"
                onClick={() => setViewingGroup(group)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && setViewingGroup(group)}
              >
                <div className="status-list-avatar">
                  {group.displayName.charAt(0).toUpperCase()}
                </div>
                <div className="status-list-info">
                  <span className="status-list-name">{group.displayName}</span>
                  <span className="status-list-desc">
                    {group.statuses.length} update
                    {group.statuses.length !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
        {groups.length === 0 && (
          <div className="status-list-empty">
            <p>No status updates</p>
            <p className="status-list-empty-hint">Tap the camera to add one</p>
          </div>
        )}
      </div>
      <button
        type="button"
        className="status-list-fab"
        onClick={() => setShowUpload(true)}
        aria-label="Add status"
      >
        <span className="status-list-fab-icon">📷</span>
      </button>
      {showUpload && (
        <div className="status-list-upload-overlay">
          <StatusUpload onUploadSuccess={handleUploadSuccess} />
          <button
            type="button"
            className="status-list-upload-close"
            onClick={() => setShowUpload(false)}
          >
            Close
          </button>
        </div>
      )}
      {viewingGroup && (
        <StatusViewer
          statusGroup={viewingGroup}
          onClose={() => setViewingGroup(null)}
        />
      )}
    </div>
  );
};

export default StatusList;
