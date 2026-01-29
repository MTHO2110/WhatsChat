import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import chatService from '../services/chatService';
import logger from '../utils/logger';

interface SocketContextType {
  socket: Socket | null;
  connected: boolean;
  reconnectAttempts: number;
  reconnect: () => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  useEffect(() => {
    if (!token || !user?.id) {
      // Disconnect if no token/user
      logger.debug('SocketContext: Disconnecting (no token/user)');
      chatService.disconnect();
      setSocket(null);
      setConnected(false);
      return;
    }

    // Initialize chat service
    logger.info('SocketContext: Initializing chat service', { userId: user.id });
    chatService.initialize(user.id, token);

    // Subscribe to connection events
    const handleConnected = () => {
      const status = chatService.getConnectionStatus();
      setSocket(status.socket);
      setConnected(status.connected);
      setReconnectAttempts(status.reconnectAttempts);
    };

    const handleDisconnected = () => {
      setConnected(false);
    };

    const handleConnectionError = (data: { attempts: number }) => {
      setReconnectAttempts(data.attempts);
    };

    const handleReconnected = (data: { attempts: number }) => {
      const status = chatService.getConnectionStatus();
      setSocket(status.socket);
      setConnected(status.connected);
      setReconnectAttempts(data.attempts);
    };

    chatService.on('connected', handleConnected);
    chatService.on('disconnected', handleDisconnected);
    chatService.on('connection-error', handleConnectionError);
    chatService.on('reconnected', handleReconnected);

    // Get initial status
    const status = chatService.getConnectionStatus();
    setSocket(status.socket);
    setConnected(status.connected);
    setReconnectAttempts(status.reconnectAttempts);

    return () => {
      chatService.off('connected', handleConnected);
      chatService.off('disconnected', handleDisconnected);
      chatService.off('connection-error', handleConnectionError);
      chatService.off('reconnected', handleReconnected);
    };
  }, [token, user?.id]);

  const handleReconnect = () => {
    chatService.reconnect();
  };

  return (
    <SocketContext.Provider value={{ socket, connected, reconnectAttempts, reconnect: handleReconnect }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
