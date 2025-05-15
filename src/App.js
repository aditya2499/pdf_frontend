import React from 'react';
import { LoginButton } from './components/Login/LoginButton';
import DocumentViewer from './components/DocumentViewer/DocumentViewer.jsx';
import { useAuth } from './context/AuthContext';
import './App.css';

function App() {
  const { userInfo, error, logout } = useAuth();

  if (!userInfo) {
    return (
      <div className="app">
        <header className="header">
          <h1>0xLearn</h1>
        </header>
        <main className="main">
          <LoginButton />
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <h1>0xLearn</h1>
          <div className="user-header">
            <img 
              src={userInfo.picture} 
              alt="Profile" 
              className="header-profile-image"
            />
            <div className="user-info-header">
              <p>{userInfo.email}</p>
            </div>
            <button className="logout-button-header" onClick={logout}>
              Logout
            </button>
          </div>
        </div>
      </header>
      <div className="viewer-container">
        <DocumentViewer />
      </div>
    </div>
  );
}

export default App; 