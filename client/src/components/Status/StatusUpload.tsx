import React, { useState, useRef } from 'react';
import { FiX, FiUpload, FiCamera } from 'react-icons/fi';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import logger from '../../utils/logger';
import './StatusUpload.css';

interface StatusUploadProps {
  onUploadSuccess: () => void;
  onClose?: () => void;
}

const StatusUpload: React.FC<StatusUploadProps> = ({ onUploadSuccess, onClose }) => {
  const { user } = useAuth();
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) {
        alert('File size must be less than 50MB');
        return;
      }
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    try {
      logger.chat('uploading-status', { type: selectedFile.type });
      const formData = new FormData();
      formData.append('media', selectedFile);

      await api.post('/status/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      logger.chat('status-uploaded');
      setSelectedFile(null);
      setPreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      if (cameraInputRef.current) {
        cameraInputRef.current.value = '';
      }
      onUploadSuccess();
      if (onClose) {
        onClose();
      }
    } catch (error: any) {
      logger.error('Failed to upload status', error);
      alert(error.response?.data?.error || 'Failed to upload status');
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    setSelectedFile(null);
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (cameraInputRef.current) {
      cameraInputRef.current.value = '';
    }
    if (onClose) {
      onClose();
    }
  };

  return (
    <div className="status-upload-panel">
      <div className="status-upload-header">
        <h3>Create Status</h3>
        {onClose && (
          <button className="close-button" onClick={handleCancel}>
            <FiX />
          </button>
        )}
      </div>

      {!selectedFile ? (
        <div className="status-upload-options">
          <label className="upload-option-button">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
            <FiUpload />
            <span>Choose from Gallery</span>
          </label>
          <label className="upload-option-button">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*,video/*"
              capture="environment"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
            <FiCamera />
            <span>Take Photo/Video</span>
          </label>
        </div>
      ) : (
        <div className="status-upload-preview">
          <div className="preview-container">
            {selectedFile.type.startsWith('image/') ? (
              <img src={preview || ''} alt="Preview" className="preview-media" />
            ) : (
              <video src={preview || ''} controls className="preview-media" />
            )}
          </div>
          <div className="upload-actions">
            <button
              className="cancel-button"
              onClick={handleCancel}
              disabled={uploading}
            >
              Cancel
            </button>
            <button
              className="upload-button"
              onClick={handleUpload}
              disabled={uploading}
            >
              {uploading ? 'Uploading...' : 'Share Status'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default StatusUpload;
