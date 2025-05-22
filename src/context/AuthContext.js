import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

// Helper functions to manage localStorage
const saveToLocalStorage = (userData, token, sessionId, chatWindowId) => {
  localStorage.setItem('userInfo', JSON.stringify(userData));
  localStorage.setItem('token', token);
  if (sessionId) {
    localStorage.setItem('sessionId', sessionId);
  }
  if (chatWindowId) {
    localStorage.setItem('chatWindowId', chatWindowId);
  }
};

const clearLocalStorage = () => {
  localStorage.removeItem('userInfo');
  localStorage.removeItem('token');
  localStorage.removeItem('sessionId');
  localStorage.removeItem('chatWindowId');
};

const getFromLocalStorage = () => {
  const userInfo = localStorage.getItem('userInfo');
  const token = localStorage.getItem('token');
  const sessionId = localStorage.getItem('sessionId');
  const chatWindowId = localStorage.getItem('chatWindowId');
  return {
    userInfo: userInfo ? JSON.parse(userInfo) : null,
    token: token || null,
    sessionId: sessionId || null,
    chatWindowId: chatWindowId || null
  };
};

export const AuthProvider = ({ children }) => {
  // Initialize state from localStorage
  const [userInfo, setUserInfo] = useState(() => getFromLocalStorage().userInfo);
  const [token, setToken] = useState(() => getFromLocalStorage().token);
  const [sessionId, setSessionId] = useState(() => getFromLocalStorage().sessionId);
  const [chatWindowId, setChatWindowId] = useState(() => getFromLocalStorage().chatWindowId);
  const [error, setError] = useState(null);

  const login = (userData, accessToken) => {
    setUserInfo(userData);
    setToken(accessToken);
    setError(null);
    saveToLocalStorage(userData, accessToken);
  };

  const logout = () => {
    setUserInfo(null);
    setToken(null);
    setSessionId(null);
    setChatWindowId(null);
    setError(null);
    clearLocalStorage();
  };

  const setAuthError = (errorMessage) => {
    setError(errorMessage);
    setUserInfo(null);
    setToken(null);
    setSessionId(null);
    setChatWindowId(null);
    clearLocalStorage();
  };

  const setCurrentSession = (newSessionId) => {
    setSessionId(newSessionId);
    if (newSessionId) {
      localStorage.setItem('sessionId', newSessionId);
    } else {
      localStorage.removeItem('sessionId');
    }
  };

  const setCurrentChatWindow = (newChatWindowId) => {
    setChatWindowId(newChatWindowId);
    if (newChatWindowId) {
      localStorage.setItem('chatWindowId', newChatWindowId);
    } else {
      localStorage.removeItem('chatWindowId');
    }
  };

  // Effect to sync localStorage with state
  useEffect(() => {
    if (token && userInfo) {
      saveToLocalStorage(userInfo, token, sessionId, chatWindowId);
    }
  }, [token, userInfo, sessionId, chatWindowId]);

  return (
    <AuthContext.Provider 
      value={{
        userInfo,
        token,
        sessionId,
        chatWindowId,
        error,
        login,
        logout,
        setAuthError,
        setCurrentSession,
        setCurrentChatWindow
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Export setAuthError for use in fetchWithAuth
export const AuthErrorContext = AuthContext; 