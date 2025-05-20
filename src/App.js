import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { LoginButton } from './components/Login/LoginButton';
import MainLayout from './components/MainLayout/MainLayout';
import LandingPage from './components/LandingPage/LandingPage';
import { useAuth } from './context/AuthContext';
import './App.css';

function App() {
  const { userInfo, error, logout } = useAuth();

  return (
    <Router>
      <div className="app">
        <header className="header">
          <div className="header-content">
            <h1>0xLearn</h1>
            <div className="user-header">
              {userInfo ? (
                <>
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
                </>
              ) : (
                <LoginButton />
              )}
            </div>
          </div>
        </header>
        <div className="viewer-container">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route 
              path="/viewer" 
              element={
                userInfo ? (
                  <MainLayout />
                ) : (
                  <Navigate to="/" replace state={{ message: "Please sign in to view documents" }} />
                )
              } 
            />
            <Route 
              path="/viewer/:session_id" 
              element={
                userInfo ? (
                  <MainLayout />
                ) : (
                  <Navigate to="/" replace state={{ message: "Please sign in to view documents" }} />
                )
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App; 