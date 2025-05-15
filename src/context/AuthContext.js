import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

// Helper functions to manage localStorage
const saveToLocalStorage = (userData, token) => {
  localStorage.setItem('userInfo', JSON.stringify(userData));
  localStorage.setItem('token', token);
};

const clearLocalStorage = () => {
  localStorage.removeItem('userInfo');
  localStorage.removeItem('token');
};

const getFromLocalStorage = () => {
  const userInfo = localStorage.getItem('userInfo');
  const token = localStorage.getItem('token');
  return {
    userInfo: userInfo ? JSON.parse(userInfo) : null,
    token: token || null
  };
};

export const AuthProvider = ({ children }) => {
  // Initialize state from localStorage
  const [userInfo, setUserInfo] = useState(() => getFromLocalStorage().userInfo);
  const [token, setToken] = useState(() => getFromLocalStorage().token);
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
    setError(null);
    clearLocalStorage();
  };

  const setAuthError = (errorMessage) => {
    setError(errorMessage);
    setUserInfo(null);
    setToken(null);
    clearLocalStorage();
  };

  // Effect to sync localStorage with state
  useEffect(() => {
    if (token && userInfo) {
      saveToLocalStorage(userInfo, token);
    }
  }, [token, userInfo]);

  return (
    <AuthContext.Provider 
      value={{
        userInfo,
        token,
        error,
        login,
        logout,
        setAuthError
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