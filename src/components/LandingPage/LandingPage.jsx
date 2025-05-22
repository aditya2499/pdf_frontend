import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './LandingPage.css';
import { API_BASE_URL } from '../../config/constants';
import { fileService } from '../../services/file.service';
// import { useAuth } from '../../context/AuthContext';
const LandingPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userInfo, token, setAuthError } = useAuth();
  const [isDragging, setIsDragging] = useState(false);
  const [message, setMessage] = useState(location.state?.message || null);
  const [sessions, setSessions] = useState([]);
  const [thumbnails, setThumbnails] = useState({});
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  // Fetch sessions when user is logged in
  useEffect(() => {
    const fetchSessions = async () => {
      if (userInfo) {
        try {
          const response = await fetch(`${API_BASE_URL}/files/sessions`,
            {
              headers: {
                'Authorization': `Bearer ${token}`,
              },
              withCredentials: true
            }
          );
          if (response.status === 401) {
            setAuthError('Session expired. Please log in again.');
            return;
          }
          const data = await response.json();
          setSessions(data.sessions);
          
          // Fetch thumbnails for each session
          data.sessions.forEach(async (session) => {
            try {
              const thumbnailResponse = await fetch(`${API_BASE_URL}/files/sessions/${session.session_id}/thumbnail`,
                {
                  headers: {
                    'Authorization': `Bearer ${token}`,
                  },
                  withCredentials: true
                }
              );
              if (thumbnailResponse.status === 401) {
                setAuthError('Session expired. Please log in again.');
                return;
              }
              if (thumbnailResponse.ok) {
                const blob = await thumbnailResponse.blob();
                const thumbnailUrl = URL.createObjectURL(blob);
                setThumbnails(prev => ({
                  ...prev,
                  [session.session_id]: thumbnailUrl
                }));
              }
            } catch (error) {
              console.error('Error fetching thumbnail:', error);
            }
          });
        } catch (error) {
          console.error('Error fetching sessions:', error);
        }
      }
    };

    fetchSessions();
  }, [userInfo]);

  // Clear thumbnails URLs when component unmounts
  useEffect(() => {
    return () => {
      Object.values(thumbnails).forEach(url => URL.revokeObjectURL(url));
    };
  }, []);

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

  const handleFileChange = async (event) => {
    if (!userInfo) {
      return; // Don't proceed if user is not logged in
    }
    if (event.target.files && event.target.files[0]) {
      setUploading(true);
      setUploadError(null);
      try {
        const response = await fileService.uploadFile(event.target.files[0], token, setAuthError);
        if (response.session_id) {
          navigate(`/viewer/${response.session_id}`);
        } else {
          setUploadError('Failed to get session ID from server.');
        }
      } catch (err) {
        setUploadError(err.message || 'Failed to upload file.');
      } finally {
        setUploading(false);
      }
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

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (!userInfo) {
      return; // Don't proceed if user is not logged in
    }
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      setUploading(true);
      setUploadError(null);
      try {
        const response = await fileService.uploadFile(files[0], token, setAuthError);
        if (response.session_id) {
          navigate(`/viewer/${response.session_id}`);
        } else {
          setUploadError('Failed to get session ID from server.');
        }
      } catch (err) {
        setUploadError(err.message || 'Failed to upload file.');
      } finally {
        setUploading(false);
      }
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
                    disabled={uploading}
                  />
                  {uploading ? 'Uploading...' : 'Choose a file'}
                </label>
                {uploadError && <div className="upload-error">{uploadError}</div>}
              </>
            ) : (
              <>
                <p>Sign in to start learning</p>
                <p className="upload-subtitle">Upload and analyze your PDFs with AI</p>
              </>
            )}
          </div>
        </div>

        {userInfo && sessions.length > 0 && (
          <div className="sessions-grid">
            <h2>Your Past Sessions</h2>
            <div className="sessions-container">
              {sessions.map((session) => (
                <div 
                  key={session.session_id} 
                  className="session-card"
                  onClick={() => navigate(`/viewer/${session.session_id}`)}
                >
                  {thumbnails[session.session_id] && (
                    <img 
                      src={thumbnails[session.session_id]} 
                      alt="Session thumbnail" 
                      className="session-thumbnail"
                    />
                  )}
                  <div className="session-info">
                    <p>{session.pdf_file_name}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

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