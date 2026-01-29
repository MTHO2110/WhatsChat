import React, { useRef, useEffect, useState } from 'react';
import { FaCamera, FaVideo, FaStop, FaTimes, FaCheck, FaImage, FaVideo as FaVideoIcon } from 'react-icons/fa';
import './Camera.css';

interface CameraProps {
  onCapture: (file: File, type: 'photo' | 'video') => void;
  onClose: () => void;
  mode?: 'photo' | 'video' | 'both';
}

const Camera: React.FC<CameraProps> = ({ onCapture, onClose, mode = 'both' }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<'photo' | 'video' | null>(null);
  const [currentMode, setCurrentMode] = useState<'photo' | 'video'>(mode === 'both' ? 'photo' : mode);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [facingMode]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      setRecordingTime(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording]);

  const startCamera = async () => {
    try {
      setError(null);
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: currentMode === 'video',
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      mediaStreamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      console.error('Error accessing camera:', err);
      setError(
        err.name === 'NotAllowedError'
          ? 'Camera permission denied. Please allow camera access.'
          : err.name === 'NotFoundError'
          ? 'No camera found on this device.'
          : 'Failed to access camera. Please try again.'
      );
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0);

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], `photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
        const previewUrl = URL.createObjectURL(blob);
        setPreview(previewUrl);
        setPreviewType('photo');
      }
    }, 'image/jpeg', 0.9);
  };

  const startRecording = () => {
    if (!mediaStreamRef.current || !videoRef.current) return;

    const options = { mimeType: 'video/webm;codecs=vp8,opus' };
    const mediaRecorder = new MediaRecorder(mediaStreamRef.current, options);
    mediaRecorderRef.current = mediaRecorder;
    recordedChunksRef.current = [];

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
      const file = new File([blob], `video-${Date.now()}.webm`, { type: 'video/webm' });
      const previewUrl = URL.createObjectURL(blob);
      setPreview(previewUrl);
      setPreviewType('video');
    };

    mediaRecorder.start();
    setIsRecording(true);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const toggleFacingMode = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleConfirm = () => {
    if (preview && previewType) {
      // Create file from preview
      fetch(preview)
        .then((res) => res.blob())
        .then((blob) => {
          const file = new File(
            [blob],
            previewType === 'photo' ? `photo-${Date.now()}.jpg` : `video-${Date.now()}.webm`,
            { type: previewType === 'photo' ? 'image/jpeg' : 'video/webm' }
          );
          onCapture(file, previewType);
          handleCancel();
        });
    }
  };

  const handleCancel = () => {
    if (preview) {
      URL.revokeObjectURL(preview);
      setPreview(null);
      setPreviewType(null);
    }
    if (!mediaStreamRef.current) {
      startCamera();
    }
  };

  const handleClose = () => {
    stopCamera();
    if (preview) {
      URL.revokeObjectURL(preview);
    }
    onClose();
  };

  if (preview) {
    return (
      <div className="camera-container">
        <div className="camera-preview">
          {previewType === 'photo' ? (
            <img src={preview} alt="Preview" />
          ) : (
            <video src={preview} controls autoPlay />
          )}
        </div>
        <div className="camera-controls">
          <button className="camera-button cancel" onClick={handleCancel}>
            <FaTimes /> Cancel
          </button>
          <button className="camera-button confirm" onClick={handleConfirm}>
            <FaCheck /> Use
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="camera-container">
      <div className="camera-header">
        <button className="camera-close" onClick={handleClose}>
          <FaTimes />
        </button>
        <div className="camera-mode-toggle">
          {mode === 'both' && (
            <>
              <button
                className={`mode-button ${currentMode === 'photo' ? 'active' : ''}`}
                onClick={() => setCurrentMode('photo')}
              >
                <FaImage /> Photo
              </button>
              <button
                className={`mode-button ${currentMode === 'video' ? 'active' : ''}`}
                onClick={() => setCurrentMode('video')}
              >
                <FaVideoIcon /> Video
              </button>
            </>
          )}
        </div>
        <button className="camera-flip" onClick={toggleFacingMode}>
          🔄
        </button>
      </div>

      <div className="camera-view">
        {error ? (
          <div className="camera-error">
            <p>{error}</p>
            <button onClick={startCamera}>Retry</button>
          </div>
        ) : (
          <>
            <video ref={videoRef} autoPlay playsInline muted={currentMode === 'photo'} />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            {isRecording && (
              <div className="recording-indicator">
                <span className="recording-dot"></span>
                <span>{formatTime(recordingTime)}</span>
              </div>
            )}
          </>
        )}
      </div>

      <div className="camera-controls">
        {!isRecording ? (
          <button
            className="camera-capture-button"
            onClick={currentMode === 'photo' ? capturePhoto : startRecording}
          >
            {currentMode === 'photo' ? <FaCamera /> : <FaVideo />}
          </button>
        ) : (
          <button className="camera-stop-button" onClick={stopRecording}>
            <FaStop />
          </button>
        )}
      </div>
    </div>
  );
};

export default Camera;
