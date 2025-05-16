import React from 'react';
import './ChatButton.css';

const ChatButton = ({ position, onClick }) => {
  return (
    <button
      className="chat-button"
      style={{
        position: 'absolute',
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: 'translateX(-50%)',
      }}
      onClick={onClick}
    >
      Chat
    </button>
  );
};

export default ChatButton; 