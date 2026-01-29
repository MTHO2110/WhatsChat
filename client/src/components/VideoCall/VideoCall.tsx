import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from '../../contexts/SocketContext';
import { useAuth } from '../../contexts/AuthContext';
import './VideoCall.css';

interface VideoCallProps {
  targetUserId: string;
  targetUserName: string;
  onEndCall: () => void;
}

const VideoCall: React.FC<VideoCallProps> = ({ targetUserId, targetUserName, onEndCall }) => {
  const { socket } = useSocket();
  const { user } = useAuth();
  const [isCalling, setIsCalling] = useState(false);
  const [isReceivingCall, setIsReceivingCall] = useState(false);
  const [callerId, setCallerId] = useState<string | null>(null);
  const [callerName, setCallerName] = useState<string>('');
  const [isConnected, setIsConnected] = useState(false);
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!socket) return;

    const handleVideoCallOffer = async (data: { from: string; fromName: string; offer: RTCSessionDescriptionInit }) => {
      setCallerId(data.from);
      setCallerName(data.fromName);
      setIsReceivingCall(true);
      
      // Create peer connection
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      });
      peerConnectionRef.current = pc;

      // Get local stream
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
        stream.getTracks().forEach(track => pc.addTrack(track, stream));
      } catch (error) {
        console.error('Error accessing media devices:', error);
        alert('Could not access camera/microphone');
        return;
      }

      // Handle remote stream
      pc.ontrack = (event) => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = event.streams[0];
        }
      };

      // Handle ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('video-call-ice-candidate', {
            to: data.from,
            candidate: event.candidate
          });
        }
      };

      // Set remote description and create answer
      await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socket.emit('video-call-answer', {
        to: data.from,
        answer: answer
      });
    };

    const handleVideoCallAnswer = async (data: { from: string; answer: RTCSessionDescriptionInit }) => {
      if (peerConnectionRef.current) {
        await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(data.answer));
        setIsConnected(true);
      }
    };

    const handleVideoCallIceCandidate = async (data: { from: string; candidate: RTCIceCandidateInit }) => {
      if (peerConnectionRef.current && data.candidate) {
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(data.candidate));
      }
    };

    const handleVideoCallEnd = () => {
      endCall();
    };

    const handleVideoCallReject = () => {
      alert('Call rejected');
      endCall();
    };

    socket.on('video-call-offer', handleVideoCallOffer);
    socket.on('video-call-answer', handleVideoCallAnswer);
    socket.on('video-call-ice-candidate', handleVideoCallIceCandidate);
    socket.on('video-call-end', handleVideoCallEnd);
    socket.on('video-call-reject', handleVideoCallReject);

    return () => {
      socket.off('video-call-offer', handleVideoCallOffer);
      socket.off('video-call-answer', handleVideoCallAnswer);
      socket.off('video-call-ice-candidate', handleVideoCallIceCandidate);
      socket.off('video-call-end', handleVideoCallEnd);
      socket.off('video-call-reject', handleVideoCallReject);
    };
  }, [socket]);

  const startCall = async () => {
    if (!socket) return;

    setIsCalling(true);
    
    // Create peer connection
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });
    peerConnectionRef.current = pc;

    // Get local stream
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      stream.getTracks().forEach(track => pc.addTrack(track, stream));
    } catch (error) {
      console.error('Error accessing media devices:', error);
      alert('Could not access camera/microphone');
      setIsCalling(false);
      return;
    }

    // Handle remote stream
    pc.ontrack = (event) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
      setIsConnected(true);
    };

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('video-call-ice-candidate', {
          to: targetUserId,
          candidate: event.candidate
        });
      }
    };

    // Create offer
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    socket.emit('video-call-offer', {
      to: targetUserId,
      offer: offer
    });
  };

  const acceptCall = async () => {
    setIsReceivingCall(false);
    setIsConnected(true);
  };

  const rejectCall = () => {
    if (socket && callerId) {
      socket.emit('video-call-reject', { to: callerId });
    }
    endCall();
  };

  const endCall = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    if (socket && (isCalling || callerId)) {
      socket.emit('video-call-end', { to: isCalling ? targetUserId : callerId });
    }
    setIsCalling(false);
    setIsReceivingCall(false);
    setIsConnected(false);
    setCallerId(null);
    onEndCall();
  };

  if (isReceivingCall) {
    return (
      <div className="video-call-overlay">
        <div className="video-call-container">
          <div className="call-info">
            <h2>Incoming call from {callerName}</h2>
          </div>
          <div className="call-actions">
            <button className="accept-call-button" onClick={acceptCall}>
              Accept
            </button>
            <button className="reject-call-button" onClick={rejectCall}>
              Reject
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isCalling || isConnected) {
    return (
      <div className="video-call-overlay">
        <div className="video-call-container">
          <div className="video-call-videos">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="remote-video"
            />
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="local-video"
            />
          </div>
          <div className="call-controls">
            <button className="end-call-button" onClick={endCall}>
              End Call
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <button className="video-call-button" onClick={startCall}>
      📹 Video Call {targetUserName}
    </button>
  );
};

export default VideoCall;
