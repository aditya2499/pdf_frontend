import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './LandingPage.css';

const LandingPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userInfo } = useAuth();
  const [isDragging, setIsDragging] = useState(false);
  const [message, setMessage] = useState(location.state?.message || null);

  // Clear message when user logs in
  useEffect(() => {
    if (userInfo) {
      setMessage(null);
      // Clear the location state
      window.history.replaceState({}, document.title);
    }
  }, [userInfo]);

  // Clear message after 5 seconds
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        setMessage(null);
        // Clear the location state
        window.history.replaceState({}, document.title);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  const handleFileChange = (event) => {
    if (!userInfo) {
      return; // Don't proceed if user is not logged in
    }
    if (event.target.files && event.target.files[0]) {
      navigate('/viewer', { state: { file: event.target.files[0] } });
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (userInfo) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (!userInfo) {
      return; // Don't proceed if user is not logged in
    }
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      navigate('/viewer', { state: { file: files[0] } });
    }
  };

  return (
    <div className="landing-page">
      <div className="landing-content">
        <h1>Welcome to 0xLearn</h1>
        <p>Your AI-powered learning companion</p>
        
        <div 
          className={`upload-zone ${isDragging ? 'dragging' : ''} ${!userInfo ? 'disabled' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="upload-content">
            <svg className="upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 15V3m0 0L8 7m4-4l4 4M2 17l.621 2.485A2 2 0 004.561 21h14.878a2 2 0 001.94-1.515L22 17" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            {userInfo ? (
              <>
                <p>Drag & drop your PDF here or</p>
                <label className="upload-button">
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  Choose a file
                </label>
              </>
            ) : (
              <>
                <p>Sign in to start learning</p>
                <p className="upload-subtitle">Upload and analyze your PDFs with AI</p>
              </>
            )}
          </div>
        </div>
        {message && (
          <div className="message-banner">
            {message}
          </div>
        )}
      </div>
    </div>
  );
};

export default LandingPage; 