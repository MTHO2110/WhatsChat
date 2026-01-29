import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import { WhatsAppThemeProvider } from './theme/WhatsAppTheme';
import { WhatsAppLoadingIndicator, Background } from './designsystem';
import { ROUTES } from './navigation/routes';
import { NavigatorProvider } from './navigation/NavigatorContext';
import PhoneVerification from './components/Auth/PhoneVerification';
import Chat from './components/Chat/Chat';
import Profile from './components/Profile/Profile';
import './App.css';

/** Wrapper for deep link: /messages/:channelId (Android Messages screen). */
function ChatMessagesRoute() {
  const { channelId } = useParams<{ channelId: string }>();
  return <Chat initialChannelId={channelId ?? undefined} />;
}

/** Wrapper for deep link: /call_info/:userId (Android CallInfo screen). */
function ChatCallInfoRoute() {
  const { userId } = useParams<{ userId: string }>();
  return <Chat initialCallUserId={userId ?? undefined} />;
}

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <WhatsAppLoadingIndicator size={48} />
      </div>
    );
  }

  return user ? <>{children}</> : <Navigate to={ROUTES.VERIFY} />;
};

function App() {
  return (
    <WhatsAppThemeProvider>
      <AuthProvider>
        <Router>
          <NavigatorProvider>
            <Background className="app-background">
              <Routes>
                <Route path={ROUTES.VERIFY} element={<PhoneVerification />} />
                <Route
                  path={ROUTES.HOME}
                  element={
                    <PrivateRoute>
                      <SocketProvider>
                        <Chat />
                      </SocketProvider>
                    </PrivateRoute>
                  }
                />
                <Route
                  path={`${ROUTES.MESSAGES}/:channelId`}
                  element={
                    <PrivateRoute>
                      <SocketProvider>
                        <ChatMessagesRoute />
                      </SocketProvider>
                    </PrivateRoute>
                  }
                />
                <Route
                  path={`${ROUTES.CALL_INFO}/:userId`}
                  element={
                    <PrivateRoute>
                      <SocketProvider>
                        <ChatCallInfoRoute />
                      </SocketProvider>
                    </PrivateRoute>
                  }
                />
                <Route
                  path={ROUTES.PROFILE}
                  element={
                    <PrivateRoute>
                      <Profile />
                    </PrivateRoute>
                  }
                />
                <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
              </Routes>
            </Background>
          </NavigatorProvider>
        </Router>
      </AuthProvider>
    </WhatsAppThemeProvider>
  );
}

export default App;
