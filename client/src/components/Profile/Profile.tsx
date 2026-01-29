import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../navigation/routes';
import { useAuth } from '../../contexts/AuthContext';
import { APP_VERSION } from '../../config/version';
import api from '../../services/api';
import './Profile.css';

const Profile: React.FC = () => {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [formData, setFormData] = useState({
    displayName: user?.displayName || '',
    username: user?.username || '',
    email: user?.email || '',
    phoneNumber: user?.phoneNumber || '',
    about: user?.about || '',
  });

  useEffect(() => {
    if (user) {
      setFormData({
        displayName: user.displayName || '',
        username: user.username || '',
        email: user.email || '',
        phoneNumber: user.phoneNumber || '',
        about: user.about || '',
      });
    }
  }, [user]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await updateProfile(formData);
      setSuccess('Profile updated successfully!');
      setIsEditing(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (user) {
      setFormData({
        displayName: user.displayName || '',
        username: user.username || '',
        email: user.email || '',
        phoneNumber: user.phoneNumber || '',
        about: user.about || '',
      });
    }
    setIsEditing(false);
    setError('');
  };

  return (
    <div className="profile-container">
      <div className="profile-header">
        <button className="back-button" onClick={() => navigate(ROUTES.HOME)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
        <h2>Profile</h2>
        {isEditing ? (
          <div className="header-actions">
            <button className="save-button" onClick={handleSave} disabled={loading}>
              {loading ? 'Saving...' : 'Save'}
            </button>
            <button className="cancel-button" onClick={handleCancel} disabled={loading}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="edit-button" onClick={() => setIsEditing(true)}>
            Edit
          </button>
        )}
      </div>

      <div className="profile-content">
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <div className="profile-avatar-section">
          <div className="profile-avatar-large">
            {user?.displayName?.charAt(0).toUpperCase() || 'U'}
          </div>
          {isEditing && (
            <button className="change-photo-button">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M12 1v6m0 6v6M5.64 5.64l4.24 4.24m4.24 4.24l4.24 4.24M1 12h6m6 0h6M5.64 18.36l4.24-4.24m4.24-4.24l4.24-4.24"></path>
              </svg>
              Change Photo
            </button>
          )}
        </div>

        <div className="profile-info-section">
          <div className="info-item">
            <label>Name</label>
            {isEditing ? (
              <input
                type="text"
                name="displayName"
                value={formData.displayName}
                onChange={handleInputChange}
                className="profile-input"
                placeholder="Your name"
              />
            ) : (
              <div className="info-value">{user?.displayName || 'Not set'}</div>
            )}
          </div>

          <div className="info-item">
            <label>Username</label>
            {isEditing ? (
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
                className="profile-input"
                placeholder="Username (optional)"
              />
            ) : (
              <div className="info-value">{user?.username ? `@${user.username}` : 'Not set'}</div>
            )}
          </div>

          <div className="info-item">
            <label>About</label>
            {isEditing ? (
              <textarea
                name="about"
                value={formData.about}
                onChange={handleInputChange}
                className="profile-textarea"
                placeholder="Tell us about yourself"
                maxLength={139}
                rows={3}
              />
            ) : (
              <div className="info-value">{user?.about || 'No status'}</div>
            )}
          </div>

          <div className="info-item">
            <label>Phone</label>
            {isEditing ? (
              <input
                type="tel"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleInputChange}
                className="profile-input"
                placeholder="Phone number"
              />
            ) : (
              <div className="info-value">{user?.phoneNumber || 'Not set'}</div>
            )}
          </div>

          <div className="info-item">
            <label>Email</label>
            {isEditing ? (
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="profile-input"
                placeholder="Email address"
              />
            ) : (
              <div className="info-value">{user?.email || 'Not set'}</div>
            )}
          </div>
        </div>

        <div className="profile-settings-section">
          <h3>Settings</h3>
          
          <div className="settings-item">
            <div className="settings-info">
              <span className="settings-icon">🔔</span>
              <div>
                <div className="settings-title">Notifications</div>
                <div className="settings-desc">Manage your notification preferences</div>
              </div>
            </div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="chevron">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </div>

          <div className="settings-item">
            <div className="settings-info">
              <span className="settings-icon">🔒</span>
              <div>
                <div className="settings-title">Privacy</div>
                <div className="settings-desc">Control who can see your information</div>
              </div>
            </div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="chevron">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </div>

          <div className="settings-item">
            <div className="settings-info">
              <span className="settings-icon">💬</span>
              <div>
                <div className="settings-title">Chat Settings</div>
                <div className="settings-desc">Message backup and media settings</div>
              </div>
            </div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="chevron">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </div>

          <div className="settings-item">
            <div className="settings-info">
              <span className="settings-icon">📱</span>
              <div>
                <div className="settings-title">Storage and Data</div>
                <div className="settings-desc">Manage storage and data usage</div>
              </div>
            </div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="chevron">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </div>

          <div className="settings-item" onClick={logout}>
            <div className="settings-info">
              <span className="settings-icon">🚪</span>
              <div>
                <div className="settings-title">Logout</div>
                <div className="settings-desc">Sign out of your account</div>
              </div>
            </div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="chevron">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </div>
        </div>
      </div>
      <footer className="profile-version">
        <span>WhatsChat v{APP_VERSION}</span>
      </footer>
    </div>
  );
};

export default Profile;
