import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { FileUpload } from '../FileUpload/FileUpload';
import './UserProfile.css';
import DocumentViewer from '../DocumentViewer/DocumentViewer';

export const UserProfile = () => {
  const { userInfo, logout } = useAuth();

  if (!userInfo) return null;

  return (
    <div className="user-info">
      <img 
        src={userInfo.picture} 
        alt="Profile" 
        className="profile-image"
      />
      <h2>Welcome, {userInfo.name}!</h2>
      <p>{userInfo.email}</p>
      <DocumentViewer />
      <button className="logout-button" onClick={logout}>
        Logout
      </button>
    </div>
  );
}; 