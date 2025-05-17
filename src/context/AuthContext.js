import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

// Helper functions to manage localStorage
const saveToLocalStorage = (userData, token, sessionId) => {
  localStorage.setItem('userInfo', JSON.stringify(userData));
  localStorage.setItem('token', token);
  if (sessionId) {
    localStorage.setItem('sessionId', sessionId);
  }
};

const clearLocalStorage = () => {
  localStorage.removeItem('userInfo');
  localStorage.removeItem('token');
  localStorage.removeItem('sessionId');
};

const getFromLocalStorage = () => {
  const userInfo = localStorage.getItem('userInfo');
  const token = localStorage.getItem('token');
  const sessionId = localStorage.getItem('sessionId');
  return {
    userInfo: userInfo ? JSON.parse(userInfo) : null,
    token: token || null,
    sessionId: sessionId || null
  };
};

export const AuthProvider = ({ children }) => {
  // Initialize state from localStorage
  const [userInfo, setUserInfo] = useState(() => getFromLocalStorage().userInfo);
  const [token, setToken] = useState(() => getFromLocalStorage().token);
  const [sessionId, setSessionId] = useState(() => getFromLocalStorage().sessionId);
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
    setError(null);
    clearLocalStorage();
  };

  const setAuthError = (errorMessage) => {
    setError(errorMessage);
    setUserInfo(null);
    setToken(null);
    setSessionId(null);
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

  // Effect to sync localStorage with state
  useEffect(() => {
    if (token && userInfo) {
      saveToLocalStorage(userInfo, token, sessionId);
    }
  }, [token, userInfo, sessionId]);

  return (
    <AuthContext.Provider 
      value={{
        userInfo,
        token,
        sessionId,
        error,
        login,
        logout,
        setAuthError,
        setCurrentSession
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