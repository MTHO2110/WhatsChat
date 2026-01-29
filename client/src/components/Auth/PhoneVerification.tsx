import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { io, Socket } from 'socket.io-client';
import api from '../../services/api';
import './Auth.css';

const PhoneVerification: React.FC = () => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [code, setCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [step, setStep] = useState<'phone' | 'code' | 'name'>('phone');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [useVoiceCall, setUseVoiceCall] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState<Date | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const { setUser } = useAuth();

  // Resend timer countdown
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  // Connect to Socket.IO for real-time OTP updates (without auth for verification flow)
  useEffect(() => {
    const newSocket = io('http://localhost:5001', {
      transports: ['websocket'],
      autoConnect: true
    });

    newSocket.on('connect', () => {
      console.log('Connected to server for OTP updates');
      setSocket(newSocket);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from server');
    });

    return () => {
      newSocket.close();
    };
  }, []);

  // Listen for real-time OTP updates via Socket.IO
  useEffect(() => {
    if (!socket) return;

    const handleOTPSent = (data: { phoneNumber: string; method: string; expiresAt: string }) => {
      if (data.phoneNumber === phoneNumber) {
        setOtpExpiresAt(new Date(data.expiresAt));
        console.log('Real-time OTP sent notification received');
      }
    };

    socket.on('otp-sent', handleOTPSent);

    return () => {
      socket.off('otp-sent', handleOTPSent);
    };
  }, [socket, phoneNumber]);

  const handleRequestOTP = async (e?: React.FormEvent, voiceCall = false) => {
    if (e) e.preventDefault();
    setError('');
    setLoading(true);
    setUseVoiceCall(voiceCall);

    try {
      const response = await api.post('/auth/verify/request', { 
        phoneNumber,
        method: voiceCall ? 'voice' : 'sms'
      });
      
      if (response.data.success) {
        setStep('code');
        setResendTimer(60); // 60 second cooldown
        
        // Set expiration time
        if (response.data.expiresAt) {
          setOtpExpiresAt(new Date(response.data.expiresAt));
        }
        
        // In development, show the code prominently
        const otpCode = response.data.code || response.data.data?.code;
        if (otpCode) {
          // Clear console first
          console.clear();
          
          // Show OTP in console with styling
          console.log(`%c${'='.repeat(60)}`, 'font-size: 18px; font-weight: bold; color: #25D366; padding: 5px;');
          console.log(`%c📱 YOUR OTP CODE: ${otpCode}`, 'font-size: 24px; font-weight: bold; color: #25D366; background: #000; padding: 15px; border: 3px solid #25D366;');
          console.log(`%c⏰ Expires in 10 minutes`, 'font-size: 16px; color: #999; padding: 5px;');
          console.log(`%c📞 Phone: ${phoneNumber}`, 'font-size: 14px; color: #ccc; padding: 5px;');
          console.log(`%c${'='.repeat(60)}`, 'font-size: 18px; font-weight: bold; color: #25D366; padding: 5px;');
          
          // Also show an alert for better visibility
          setTimeout(() => {
            alert(`🔐 OTP CODE\n\n${otpCode}\n\n⏰ Expires in 10 minutes\n📞 Phone: ${phoneNumber}`);
          }, 500);
        } else {
          console.warn('OTP code not received in response:', response.data);
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = () => {
    handleRequestOTP(undefined, useVoiceCall);
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Use the same phone number format that was used when requesting OTP
      const trimmedCode = code.trim();
      console.log('Verification request:', { 
        phoneNumber, 
        code: trimmedCode,
        codeLength: trimmedCode.length,
        codeType: typeof trimmedCode
      });
      
      const response = await api.post('/auth/verify/confirm', { 
        phoneNumber: phoneNumber, // Use the same phone number from state
        code: trimmedCode,
        displayName: displayName || undefined
      });
      
      // Handle different response formats
      const token = response.data.token || response.data.data?.token;
      const user = response.data.user || response.data.data?.user;
      
      if (!token || !user) {
        console.error('Invalid response format:', response.data);
        throw new Error('Invalid response from server');
      }
      
      // Store token and user
      localStorage.setItem('token', token);
      if (response.data.refreshToken) {
        localStorage.setItem('refreshToken', response.data.refreshToken);
      }
      localStorage.setItem('user', JSON.stringify(user));
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      // Update auth context
      setUser(user);
      
      // If user doesn't have a display name, ask for it
      if (!user.displayName || user.displayName === phoneNumber) {
        setStep('name');
      } else {
        // Redirect to chat
        window.location.href = '/';
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || err.response?.data?.message || 'Verification failed';
      console.error('Verification error:', err.response?.data || err.message);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSetName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Please enter your name');
      return;
    }

    setLoading(true);
    try {
      await api.put('/user/profile', { displayName });
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      storedUser.displayName = displayName;
      localStorage.setItem('user', JSON.stringify(storedUser));
      setUser(storedUser);
      window.location.href = '/';
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to set name');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">WhatsChat</h1>
        
        {step === 'phone' && (
          <>
            <p className="auth-subtitle">Enter your phone number</p>
            <p className="auth-hint">You'll receive a 6-digit code via SMS</p>
            <form onSubmit={(e) => handleRequestOTP(e, false)} className="auth-form">
              {error && <div className="error-message">{error}</div>}
              
              <div className="form-group">
                <input
                  type="tel"
                  placeholder="Phone number with country code (e.g., +1234567890)"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  required
                  className="form-input"
                  autoFocus
                />
              </div>
              
              <button type="submit" disabled={loading || !phoneNumber} className="auth-button">
                {loading ? 'Sending...' : 'Next'}
              </button>
            </form>
          </>
        )}

        {step === 'code' && (
          <>
            <p className="auth-subtitle">Enter the 6-digit code</p>
            <p className="auth-hint">
              {useVoiceCall 
                ? `We'll call ${phoneNumber} with the code`
                : `We sent a code to ${phoneNumber}`
              }
              <span style={{ display: 'block', marginTop: '12px', fontSize: '14px', color: '#25D366', fontWeight: 'bold' }}>
                💡 Check your browser console (F12) or the alert popup for your OTP code!
              </span>
            </p>
            <form onSubmit={handleVerifyOTP} className="auth-form">
              {error && <div className="error-message">{error}</div>}
              
              <div className="form-group">
                <input
                  type="text"
                  placeholder="6-digit code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  maxLength={6}
                  className="form-input"
                  style={{ textAlign: 'center', fontSize: '24px', letterSpacing: '8px' }}
                  autoFocus
                />
              </div>
              
              <button type="submit" disabled={loading || code.length !== 6} className="auth-button">
                {loading ? 'Verifying...' : 'Verify'}
              </button>
              
              <div className="auth-actions">
                {resendTimer > 0 ? (
                  <p className="resend-timer">Resend code in {resendTimer}s</p>
                ) : (
                  <button 
                    type="button" 
                    onClick={handleResendCode}
                    className="auth-link-button"
                    disabled={loading}
                  >
                    Resend code
                  </button>
                )}
                
                {!useVoiceCall && (
                  <button 
                    type="button" 
                    onClick={() => handleRequestOTP(undefined, true)}
                    className="auth-link-button"
                    disabled={loading || resendTimer > 0}
                    style={{ marginTop: '8px' }}
                  >
                    Call me instead
                  </button>
                )}
                
                <button 
                  type="button" 
                  onClick={() => {
                    setStep('phone');
                    setCode('');
                    setResendTimer(0);
                  }}
                  className="auth-link-button"
                  style={{ marginTop: '8px' }}
                >
                  Change phone number
                </button>
              </div>
            </form>
          </>
        )}

        {step === 'name' && (
          <>
            <p className="auth-subtitle">Profile info</p>
            <p className="auth-hint">Provide your name and an optional profile picture</p>
            <form onSubmit={handleSetName} className="auth-form">
              {error && <div className="error-message">{error}</div>}
              
              <div className="form-group">
                <input
                  type="text"
                  placeholder="Your name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                  className="form-input"
                  autoFocus
                />
              </div>
              
              <button type="submit" disabled={loading || !displayName.trim()} className="auth-button">
                {loading ? 'Saving...' : 'Next'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default PhoneVerification;
