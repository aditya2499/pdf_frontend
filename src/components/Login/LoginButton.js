import React from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { authService } from '../../services/auth.service';
import { useAuth } from '../../context/AuthContext';
import './LoginButton.css';

export const LoginButton = () => {
  const { login, setAuthError } = useAuth();

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const { token, user } = await authService.googleLogin(credentialResponse.credential);
      login(user, token);
    } catch (error) {
      if (error.response) {
        setAuthError(error.response.data.message || 'Authentication failed');
      } else if (error.request) {
        setAuthError('Could not connect to the server');
      } else {
        setAuthError('Login failed. Please try again.');
      }
    }
  };

  const handleGoogleError = () => {
    setAuthError('Google login failed. Please try again.');
  };

  return (
    <div className="login-container">
      <GoogleLogin
        onSuccess={handleGoogleSuccess}
        onError={handleGoogleError}
        useOneTap
      />
    </div>
  );
}; 