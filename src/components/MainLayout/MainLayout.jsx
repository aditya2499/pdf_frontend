import React, { useState, useRef, useEffect } from 'react';
import PDFViewer from '../PDFViewer/PDFViewer';
import './MainLayout.css';

const MainLayout = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedText, setSelectedText] = useState('');
  const [showSelectedText, setShowSelectedText] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const scrollHeight = textarea.scrollHeight;
      textarea.style.height = `${Math.min(scrollHeight, 120)}px`;
    }
  }, [inputValue]);

  const handleFileChange = (event) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedFile(event.target.files[0]);
    }
  };

  const handleChatButtonClick = (text) => {
    setSelectedText(text);
    setShowSelectedText(true);
  };

  const handleCloseSelectedText = () => {
    setSelectedText('');
    setShowSelectedText(false);
  };

  const handleInputChange = (e) => {
    setInputValue(e.target.value);
  };

  const handleSubmit = () => {
    if (inputValue.trim()) {
      // Add user message
      const userMessage = {
        text: inputValue,
        type: 'user',
        timestamp: new Date().getTime(),
        referencedText: showSelectedText ? selectedText : null
      };
      
      // Add assistant message
      const assistantMessage = {
        text: "I'm processing your request...",
        type: 'assistant',
        timestamp: new Date().getTime() + 1
      };

      setMessages(prevMessages => [...prevMessages, userMessage, assistantMessage]);
      setInputValue('');
      
      // Reset textarea height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }

      // Clear selected text after sending
      if (showSelectedText) {
        handleCloseSelectedText();
      }
    }
  };

  const handleKeyPress = async (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const renderMessage = (message) => {
    return (
      <div
        key={message.timestamp}
        className={`message ${message.type}-message`}
      >
        {message.referencedText && (
          <div className="referenced-text">
            {message.referencedText}
          </div>
        )}
        {message.text && <div>{message.text}</div>}
      </div>
    );
  };

  return (
    <div className="main-layout">
      {/* Left Panel - PDF Viewer */}
      <div className="panel pdf-panel">
        <div className="upload-section">
          <label className="upload-button">
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            Upload Content
          </label>
        </div>
        <div className="pdf-container">
          <PDFViewer file={selectedFile} onChatClick={handleChatButtonClick} />
        </div>
      </div>

      {/* Middle Panel - Lesson Breakdown */}
      <div className="panel breakdown-panel">
        <div className="panel-header">Lesson Breakdown</div>
        <div className="panel-content">
          {selectedFile ? (
            <div className="breakdown-content">
              {/* Breakdown content will go here */}
              <p>Rendered Breakdown PDF</p>
            </div>
          ) : (
            <div className="empty-state">
              Upload a document to see the breakdown
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Interactive Section */}
      <div className="panel interactive-panel">
        <div className="panel-header">
          <div className="tab-group">
            <button className="tab-button active">Interactive</button>
            <button className="tab-button">Summary</button>
            <button className="tab-button">Quiz</button>
            <button className="tab-button">Concept Map</button>
          </div>
        </div>
        <div className="panel-content">
          <div className="chat-container">
            <div className="chat-messages">
              {messages.map(renderMessage)}
              <div ref={messagesEndRef} />
            </div>
            <div className="chat-input-container">
              {showSelectedText && selectedText && (
                <div className="selected-text-container">
                  <p className="selected-text">{selectedText}</p>
                  <button 
                    className="close-button"
                    onClick={handleCloseSelectedText}
                    aria-label="Close"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                </div>
              )}
              <div className="input-wrapper">
                <textarea
                  ref={textareaRef}
                  rows="1"
                  placeholder="Ask questions..."
                  className="chat-input"
                  value={inputValue}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyPress}
                />
                <button
                  className="submit-button"
                  onClick={handleSubmit}
                  disabled={!inputValue.trim()}
                  aria-label="Send message"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MainLayout; 