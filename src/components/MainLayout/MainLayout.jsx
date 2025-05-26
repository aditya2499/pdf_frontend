import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PDFViewer from '../PDFViewer/PDFViewer';
import { useAuth } from '../../context/AuthContext';
import { chatService } from '../../services/chat.service';
import { fileService } from '../../services/file.service';
import './MainLayout.css';
import { API_BASE_URL } from '../../config/constants'
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import remarkGfm from 'remark-gfm';

const MainLayout = () => {
  const navigate = useNavigate();
  const { session_id } = useParams();
  const [selectedText, setSelectedText] = useState('');
  const [showSelectedText, setShowSelectedText] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [pdfUrl, setPdfUrl] = useState(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const { token, sessionId, chatWindowId, setCurrentSession, setCurrentChatWindow, setAuthError } = useAuth();
  const [chatWindows, setChatWindows] = useState([]);
  const [selectedChatWindowId, setSelectedChatWindowId] = useState(null);
  const [svgRenderingSupported, setSvgRenderingSupported] = useState(true);

  // Handle loading PDF by session_id
  useEffect(() => {
    const fetchSessionAndPdf = async () => {
      if (session_id) {
        try {
          // Fetch session info
          const sessionRes = await fetch(`${API_BASE_URL}/files/sessions/${session_id}`, {
            headers: {
              'Authorization': `Bearer ${token}`,
            },
            credentials: 'include',
          });
          if (sessionRes.status === 401) {
            setAuthError('Session expired. Please log in again.');
            return;
          }
          if (!sessionRes.ok) throw new Error('Failed to fetch session info');
          const sessionData = await sessionRes.json();
          setCurrentSession(session_id);
          const windows = sessionData.session?.chat_windows || [];
          setChatWindows(windows);
          if (windows.length > 0) {
            setSelectedChatWindowId(windows[0]._id);
            setCurrentChatWindow(windows[0]._id);
          }
          // Fetch PDF
          const pdfBlob = await fileService.getPdfBySessionId(session_id, token, setAuthError);
          const url = URL.createObjectURL(pdfBlob);
          setPdfUrl(url);
        } catch (err) {
          navigate('/', { replace: true });
        }
      } else {
        setPdfUrl(null);
      }
    };
    fetchSessionAndPdf();
    // Cleanup blob URL on unmount
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
    // eslint-disable-next-line
  }, [session_id, token]);

  // Fetch messages for selected chat window
  useEffect(() => {
    const fetchMessages = async () => {
      if (selectedChatWindowId) {
        try {
          const res = await fetch(`${API_BASE_URL}/files/windows/${selectedChatWindowId}/messages`, {
            headers: {
              'Authorization': `Bearer ${token}`,
            },
            credentials: 'include',
          });
          if (res.status === 401) {
            setAuthError('Session expired. Please log in again.');
            return;
          }
          if (!res.ok) throw new Error('Failed to fetch messages');
          const data = await res.json();
          // Map API messages to UI format
          const mappedMessages = (data.messages || []).map(msg => ({
            text: msg.content,
            type: msg.role === 'user' ? 'user' : 'assistant',
            timestamp: new Date(msg.created_at).getTime(),
          }));
          setMessages(mappedMessages);
        } catch (err) {
          setMessages([{ text: 'Failed to load messages.', type: 'assistant', isError: true, timestamp: Date.now() }]);
        }
      } else {
        setMessages([]);
      }
    };
    fetchMessages();
  }, [selectedChatWindowId, token]);

  useEffect(() => {
    if (!session_id) {
      navigate('/', { replace: true });
    }
  }, [session_id, navigate]);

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
        // Send message and handle streaming response
        let accumulatedText = "";
        await chatService.sendMessage(
          sessionId,
          chatWindowId,
          inputValue,
          quote,
          token,
          (chunk) => {
            // Fix: Extract text from chunk object instead of concatenating the whole object
            let chunkText = '';
            if (typeof chunk === 'string') {
              chunkText = chunk;
            } else if (chunk && chunk.text) {
              chunkText = chunk.text;
            } else if (chunk && chunk.type === 'content' && chunk.text) {
              chunkText = chunk.text;
            } else if (chunk && chunk.type === 'lesson_plan' && chunk.data) {
              // Handle lesson plan - data is already formatted text
              chunkText = chunk.data;
            }
            
            accumulatedText += chunkText;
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
            console.error('Error:', error);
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
          },
          setAuthError
        );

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

  // Check browser SVG rendering capability
  useEffect(() => {
    // Test if browser supports our SVG rendering approach
    const testSvgSupport = () => {
      try {
        // Test if rehypeRaw works properly
        const testElement = document.createElement('div');
        testElement.innerHTML = '<svg><rect style="fill: red;"></rect></svg>';
        const svgEl = testElement.querySelector('svg');
        return svgEl && svgEl.tagName === 'svg';
      } catch (error) {
        console.warn('SVG rendering not fully supported, using fallback');
        return false;
      }
    };
    
    setSvgRenderingSupported(testSvgSupport());
  }, []);

  // Custom component to render messages with SVG support
  const renderMessageContent = (text) => {
    // Check if the text contains SVG
    if (!text.includes('<svg')) {
      // No SVG found, render normally
      return (
        <ReactMarkdown 
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeRaw]}
        >
          {text}
        </ReactMarkdown>
      );
    }

    // If SVG rendering is not supported, use a safer fallback
    if (!svgRenderingSupported) {
      return (
        <div className="message-content">
          <ReactMarkdown 
            remarkPlugins={[remarkGfm]}
          >
            {text.replace(/<svg[\s\S]*?<\/svg>/g, '`[SVG Diagram]`')}
          </ReactMarkdown>
          {/* Extract and display SVG separately */}
          {text.match(/<svg[\s\S]*?<\/svg>/g)?.map((svgContent, index) => (
            <div 
              key={`svg-${index}`}
              className="svg-fallback"
              style={{
                border: '1px solid #ddd',
                borderRadius: '4px',
                padding: '10px',
                margin: '10px 0',
                backgroundColor: '#f9f9f9'
              }}
              dangerouslySetInnerHTML={{ __html: svgContent }}
            />
          ))}
        </div>
      );
    }

    // For supported browsers, use the enhanced approach
    return (
      <div className="message-content">
        <ReactMarkdown 
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeRaw]}
          components={{
            // Handle SVG elements specifically
            svg: ({ node, style, ...props }) => {
              // Convert style string to object if needed
              let styleObj = {
                maxWidth: '100%', 
                height: 'auto',
                display: 'block',
                margin: '10px 0'
              };
              
              if (style && typeof style === 'string') {
                // Parse CSS string to object
                const styleEntries = style.split(';').filter(Boolean);
                const parsedStyle = {};
                styleEntries.forEach(entry => {
                  const [key, value] = entry.split(':').map(s => s.trim());
                  if (key && value) {
                    // Convert kebab-case to camelCase
                    const camelKey = key.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
                    parsedStyle[camelKey] = value;
                  }
                });
                styleObj = { ...styleObj, ...parsedStyle };
              } else if (style && typeof style === 'object') {
                styleObj = { ...styleObj, ...style };
              }
              
              return (
                <svg 
                  {...props}
                  style={styleObj}
                />
              );
            },
            // Handle other SVG child elements that might have style strings
            rect: ({ node, style, ...props }) => {
              let styleObj = {};
              if (style && typeof style === 'string') {
                const styleEntries = style.split(';').filter(Boolean);
                styleEntries.forEach(entry => {
                  const [key, value] = entry.split(':').map(s => s.trim());
                  if (key && value) {
                    const camelKey = key.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
                    styleObj[camelKey] = value;
                  }
                });
              } else if (style && typeof style === 'object') {
                styleObj = style;
              }
              return <rect {...props} style={styleObj} />;
            },
            circle: ({ node, style, ...props }) => {
              let styleObj = {};
              if (style && typeof style === 'string') {
                const styleEntries = style.split(';').filter(Boolean);
                styleEntries.forEach(entry => {
                  const [key, value] = entry.split(':').map(s => s.trim());
                  if (key && value) {
                    const camelKey = key.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
                    styleObj[camelKey] = value;
                  }
                });
              } else if (style && typeof style === 'object') {
                styleObj = style;
              }
              return <circle {...props} style={styleObj} />;
            },
            path: ({ node, style, ...props }) => {
              let styleObj = {};
              if (style && typeof style === 'string') {
                const styleEntries = style.split(';').filter(Boolean);
                styleEntries.forEach(entry => {
                  const [key, value] = entry.split(':').map(s => s.trim());
                  if (key && value) {
                    const camelKey = key.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
                    styleObj[camelKey] = value;
                  }
                });
              } else if (style && typeof style === 'object') {
                styleObj = style;
              }
              return <path {...props} style={styleObj} />;
            },
            // Ensure other elements render normally
            p: ({ node, ...props }) => <p {...props} />,
            pre: ({ node, ...props }) => <pre {...props} />,
            code: ({ node, ...props }) => <code {...props} />
          }}
        >
          {text}
        </ReactMarkdown>
      </div>
    );
  };

  const renderMessage = (message) => {
    return (
      <div
        key={message.timestamp + Math.random()}
        className={`message ${message.type}-message ${message.isError ? 'error' : ''} ${message.isStreaming ? 'streaming' : ''}`}
      >
        {message.referencedText && (
          <div className="referenced-text">
            {message.referencedText}
          </div>
        )}
        {message.text && renderMessageContent(message.text)}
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

  const handleChatWindowClick = (windowId) => {
    if (isStreaming) return; // Prevent switching while streaming
    setSelectedChatWindowId(windowId);
    setCurrentChatWindow(windowId);
  };

  // Helper: create new chat window
  const createNewChatWindow = async (sessionId, token) => {
    const res = await fetch(`${API_BASE_URL}/chat/windows`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      credentials: 'include',
      body: JSON.stringify({
        session_id: sessionId,
        name: 'New Chat',
        window_type: 'basic',
      }),
    });
    if (res.status === 401) {
      setAuthError('Session expired. Please log in again.');
      return;
    }
    if (!res.ok) throw new Error('Failed to create chat window');
    return await res.json();
  };

  const handleAddChatWindow = async () => {
    try {
      const newWindow = await createNewChatWindow(session_id, token);
      const newWinObj = {
        _id: newWindow.chat_window._id || newWindow.id || newWindow.session_id + '-' + Date.now(),
        ...newWindow,
      };
      setChatWindows(prev => [...prev, newWinObj]);
      setSelectedChatWindowId(newWinObj._id);
      setCurrentChatWindow(newWinObj._id);
    } catch (err) {
      setMessages([{ text: 'Failed to create new chat window.', type: 'assistant', isError: true, timestamp: Date.now() }]);
    }
  };

  return (
    <div className="main-layout">
      {/* Left Panel - PDF Viewer */}
      <div className="panel pdf-panel">
        {/* <div className="upload-section">
          <label className="upload-button">
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            Upload Content
          </label>
        </div> */}
        <div className="pdf-container">
          <PDFViewer file={pdfUrl} onChatClick={handleChatButtonClick} />
        </div>
      </div>

      {/* Right Panel - Interactive Section */}
      <div className="panel interactive-panel">
        {/* Chat Windows Tabs */}
        <div className="panel-header">
          <div className="tab-group" style={{ display: 'flex', overflowX: 'auto', gap: 4 }}>
            {chatWindows.map((win) => (
              <button
                key={win._id}
                className={`tab-button${selectedChatWindowId === win._id ? ' active' : ''}`}
                onClick={() => handleChatWindowClick(win._id)}
                disabled={isStreaming}
                style={{ flex: '0 0 auto' }}
              >
                {win.name || 'Chat'}
              </button>
            ))}
            <button
              className="tab-button add-tab"
              onClick={handleAddChatWindow}
              disabled={isStreaming}
              aria-label="Add new chat window"
              style={{ flex: '0 0 auto', marginLeft: 8, fontSize: 20, fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32 }}
            >
              +
            </button>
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