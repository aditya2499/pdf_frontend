import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import PDFViewer from '../PDFViewer/PDFViewer';
import { useAuth } from '../../context/AuthContext';
import { chatService } from '../../services/chat.service';
import { streamService } from '../../services/stream.service';
import './MainLayout.css';

const MainLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [selectedFile, setSelectedFile] = useState(location.state?.file || null);
  const [selectedText, setSelectedText] = useState('');
  const [showSelectedText, setShowSelectedText] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const { token, sessionId, chatWindowId } = useAuth();

  useEffect(() => {
    if (!location.state?.file) {
      navigate('/', { replace: true });
    }
  }, [location.state, navigate]);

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
    setShowSelectedText(Boolean(text));
  };

  const handleCloseSelectedText = () => {
    setSelectedText('');
    setShowSelectedText(false);
  };

  const handleInputChange = (e) => {
    setInputValue(e.target.value);
  };

  const handleSubmit = async () => {
    if (inputValue.trim() && chatWindowId) {
      const quote = showSelectedText ? selectedText : null;
      
      // Add user message to UI immediately
      const userMessage = {
        text: inputValue,
        type: 'user',
        timestamp: new Date().getTime(),
        referencedText: quote
      };
      
      // Add temporary assistant message
      const tempAssistantMessage = {
        text: "",
        type: 'assistant',
        timestamp: new Date().getTime() + 1,
        isStreaming: true
      };

      setMessages(prevMessages => [...prevMessages, userMessage, tempAssistantMessage]);
      setInputValue('');
      setIsStreaming(true);
      
      // Reset textarea height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }

      try {
        // Send message to API
        const response = await chatService.sendMessage(
          sessionId,
          chatWindowId,
          inputValue,
          quote,
          token
        );

        // Start streaming the assistant's response
        let accumulatedText = "";
        const cleanup = streamService.streamMessage(
          response.message['_id'],
          token,
          (chunk) => {
            accumulatedText += chunk;
            // Update the assistant message with the accumulated text
            setMessages(prevMessages => {
              const newMessages = [...prevMessages];
              const lastMessage = newMessages[newMessages.length - 1];
              if (lastMessage.type === 'assistant' && lastMessage.isStreaming) {
                lastMessage.text = accumulatedText;
              }
              return newMessages;
            });
          },
          (error) => {
            console.error('Streaming error:', error);
            setMessages(prevMessages => {
              const newMessages = [...prevMessages];
              const lastMessage = newMessages[newMessages.length - 1];
              if (lastMessage.type === 'assistant' && lastMessage.isStreaming) {
                lastMessage.text = "Sorry, there was an error processing your message. Please try again.";
                lastMessage.isError = true;
                lastMessage.isStreaming = false;
              }
              return newMessages;
            });
            setIsStreaming(false);
          },
          () => {
            // On complete, remove the streaming flag
            setMessages(prevMessages => {
              const newMessages = [...prevMessages];
              const lastMessage = newMessages[newMessages.length - 1];
              if (lastMessage.type === 'assistant' && lastMessage.isStreaming) {
                lastMessage.isStreaming = false;
              }
              return newMessages;
            });
            setIsStreaming(false);
          }
        );

        // Cleanup streaming when component unmounts or on error
        return () => cleanup();
      } catch (error) {
        console.error('Error sending message:', error);
        // Update the temporary assistant message with the error
        setMessages(prevMessages => {
          const newMessages = [...prevMessages];
          const lastMessage = newMessages[newMessages.length - 1];
          if (lastMessage.type === 'assistant' && lastMessage.isStreaming) {
            lastMessage.text = "Sorry, there was an error processing your message. Please try again.";
            lastMessage.isError = true;
            lastMessage.isStreaming = false;
          }
          return newMessages;
        });
        setIsStreaming(false);
      }

      // Clear selected text after sending
      if (showSelectedText) {
        handleCloseSelectedText();
      }
    } else if (!chatWindowId) {
      // Show error message if no chat window ID is available
      setMessages(prevMessages => [...prevMessages, {
        text: "Please wait for the document to finish uploading before sending messages.",
        type: 'assistant',
        timestamp: new Date().getTime(),
        isError: true
      }]);
    }
  };

  const handleKeyPress = async (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !isStreaming) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const renderMessage = (message) => {
    return (
      <div
        key={message.timestamp}
        className={`message ${message.type}-message ${message.isError ? 'error' : ''} ${message.isStreaming ? 'streaming' : ''}`}
      >
        {message.referencedText && (
          <div className="referenced-text">
            {message.referencedText}
          </div>
        )}
        {message.text && <div>{message.text}</div>}
        {message.isStreaming && (
          <div className="streaming-indicator">
            <span className="dot"></span>
            <span className="dot"></span>
            <span className="dot"></span>
          </div>
        )}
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
                  disabled={!inputValue.trim() || isStreaming}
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