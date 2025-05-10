import React from 'react';
import { LoginButton } from './components/Login/LoginButton';
import { UserProfile } from './components/UserProfile/UserProfile';
import { useAuth } from './context/AuthContext';
import './App.css';

function App() {
  const { userInfo, error } = useAuth();

  return (
    <div className="app">
      <header className="header">
        <h1>0xLearn</h1>
      </header>
      <main className="main">
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}
        
        {!userInfo ? <LoginButton /> : <UserProfile />}
      </main>
    </div>
  );
}

export default App; 