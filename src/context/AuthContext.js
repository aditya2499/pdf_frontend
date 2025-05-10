import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [userInfo, setUserInfo] = useState(null);
  const [token, setToken] = useState(null);
  const [error, setError] = useState(null);

  const login = (userData, accessToken) => {
    setUserInfo(userData);
    setToken(accessToken);
    setError(null);
  };

  const logout = () => {
    setUserInfo(null);
    setToken(null);
    setError(null);
  };

  const setAuthError = (errorMessage) => {
    setError(errorMessage);
    setUserInfo(null);
    setToken(null);
  };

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