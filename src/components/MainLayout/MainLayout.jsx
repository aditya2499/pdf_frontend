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
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import katex from 'katex';
import 'katex/dist/katex.min.css';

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
            referencedText: msg.quote || null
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
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "auto", block: "end" });
    }
  };

  useEffect(() => {
    // Only scroll if there are messages and it's likely a new message was added
    if (messages.length > 0 && (isStreaming || messages[messages.length - 1]?.timestamp > Date.now() - 5000)) {
      const timer = setTimeout(scrollToBottom, 50);
      return () => clearTimeout(timer);
    }
  }, [messages, isStreaming]);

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
            } else if (chunk && chunk.type === 'tying_it_all_together' && chunk.data) {
              // Handle tying it all together - data is already formatted text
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

  // SVG sanitization and validation
  const sanitizeSVG = (svgString) => {
    try {
      // Basic SVG validation and fixes
      let cleanSvg = svgString.trim();
      
      // Ensure SVG has proper namespace
      if (!cleanSvg.includes('xmlns=')) {
        cleanSvg = cleanSvg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      
      // Ensure SVG has viewBox for responsiveness (if no width/height)
      if (!cleanSvg.includes('viewBox=') && !cleanSvg.includes('width=') && !cleanSvg.includes('height=')) {
        cleanSvg = cleanSvg.replace('<svg', '<svg viewBox="0 0 400 300"');
      }
      
      // Fix incomplete or malformed defs/marker sections
      if (cleanSvg.includes('<defs>') && !cleanSvg.includes('</defs>')) {
        // If defs is incomplete, remove the entire defs section
        cleanSvg = cleanSvg.replace(/<defs>[\s\S]*?$/g, '');
      }
      
      if (cleanSvg.includes('<marker') && !cleanSvg.includes('</marker>')) {
        // If marker is incomplete, remove incomplete marker definitions
        cleanSvg = cleanSvg.replace(/<marker[^>]*>[\s\S]*?$/g, '');
      }
      
      // Remove any incomplete tags at the end
      cleanSvg = cleanSvg.replace(/<[^>]*$/g, '');
      
      // Ensure SVG ends properly
      if (!cleanSvg.endsWith('</svg>')) {
        cleanSvg += '</svg>';
      }
      
      // Fix self-closing tags that are missing the slash
      cleanSvg = cleanSvg.replace(/<(rect|circle|ellipse|line|path|polygon|polyline)([^>]*?)(?<!\/)>/g, '<$1$2/>');
      
      // Fix any double slashes that might have been created
      cleanSvg = cleanSvg.replace(/\/\/>/g, '/>');
      
      // Remove any potential script tags for security
      cleanSvg = cleanSvg.replace(/<script[\s\S]*?<\/script>/gi, '');
      
      // Fix common attribute issues (but keep them as strings for HTML compatibility)
      // Don't convert to camelCase as it might break HTML parsing
      
      // Test if the cleaned SVG is valid
      const parser = new DOMParser();
      const doc = parser.parseFromString(cleanSvg, 'image/svg+xml');
      const parseError = doc.querySelector('parsererror');
      
      if (parseError) {
        console.warn('SVG parsing error:', parseError.textContent);
        console.warn('Problematic SVG:', cleanSvg.substring(0, 300) + '...');
        
        // Try a more aggressive cleanup - remove complex elements
        let simplifiedSvg = cleanSvg;
        simplifiedSvg = simplifiedSvg.replace(/<defs>[\s\S]*?<\/defs>/g, '');
        simplifiedSvg = simplifiedSvg.replace(/<marker[\s\S]*?<\/marker>/g, '');
        simplifiedSvg = simplifiedSvg.replace(/marker-end="[^"]*"/g, '');
        simplifiedSvg = simplifiedSvg.replace(/marker-start="[^"]*"/g, '');
        
        // Test simplified version
        const simplifiedDoc = parser.parseFromString(simplifiedSvg, 'image/svg+xml');
        const simplifiedError = simplifiedDoc.querySelector('parsererror');
        
        if (!simplifiedError) {
          console.log('Using simplified SVG without markers/defs');
          return simplifiedSvg;
        }
        
        return null;
      }
      
      return cleanSvg;
    } catch (error) {
      console.error('SVG sanitization error:', error);
      return null;
    }
  };

  // SVG LaTeX post-processing function
  const processSVGWithMath = (svgContent) => {
    try {
      // Parse the SVG
      const parser = new DOMParser();
      const svgDoc = parser.parseFromString(svgContent, 'image/svg+xml');
      const svgElement = svgDoc.documentElement;
      
      // Check for parsing errors
      const parseError = svgElement.querySelector('parsererror');
      if (parseError) {
        console.warn('SVG parsing error in math processing:', parseError.textContent);
        return svgContent; // Return original if parsing fails
      }
      
      // Find all text elements with LaTeX expressions
      const textElements = svgElement.querySelectorAll('text');
      
      textElements.forEach(textEl => {
        const content = textEl.textContent;
        
        // Check if text contains LaTeX ($ symbols or \sqrt patterns)
        if (content && (content.includes('$') || content.includes('\\sqrt'))) {
          try {
            // Extract LaTeX expression - handle both $...$ and \sqrt{...} patterns
            let latexExpr = content;
            
            // Handle $...$ wrapped expressions
            const dollarMatch = content.match(/\$([^$]+)\$/);
            if (dollarMatch) {
              latexExpr = dollarMatch[1];
            }
            // Handle raw LaTeX expressions like \sqrt{...}
            else if (content.includes('\\')) {
              latexExpr = content;
            }
            
            // Create foreignObject to embed KaTeX HTML
            const foreignObject = svgDoc.createElementNS('http://www.w3.org/2000/svg', 'foreignObject');
            
            // Copy position and styling from original text
            const x = textEl.getAttribute('x') || '0';
            const y = textEl.getAttribute('y') || '0';
            const fontSize = textEl.getAttribute('font-size') || '14';
            
            // Set foreignObject attributes with some padding for math symbols
            foreignObject.setAttribute('x', x);
            foreignObject.setAttribute('y', parseFloat(y) - parseFloat(fontSize) * 0.8); // Adjust for text baseline
            foreignObject.setAttribute('width', '200'); // Generous width for math
            foreignObject.setAttribute('height', parseFloat(fontSize) * 2); // Height based on font size
            
            // Create HTML div with KaTeX
            const div = svgDoc.createElementNS('http://www.w3.org/1999/xhtml', 'div');
            div.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
            div.style.cssText = `
              font-size: ${fontSize}px; 
              text-align: left; 
              display: flex; 
              align-items: center;
              color: ${textEl.getAttribute('fill') || '#000'};
              font-family: inherit;
            `;
            
            // Render with KaTeX
            const katexHTML = katex.renderToString(latexExpr, {
              throwOnError: false,
              displayMode: false,
              output: 'html'
            });
            
            div.innerHTML = katexHTML;
            foreignObject.appendChild(div);
            
            // Replace the text element with foreignObject
            textEl.parentNode.replaceChild(foreignObject, textEl);
            
          } catch (katexError) {
            console.warn('KaTeX rendering error:', katexError, 'for expression:', content);
            // Keep original text if KaTeX fails
          }
        }
      });
      
      // Return processed SVG
      return new XMLSerializer().serializeToString(svgElement);
      
    } catch (error) {
      console.error('SVG math processing error:', error);
      return svgContent; // Return original content if processing fails
    }
  };

  // Check browser SVG rendering capability
  useEffect(() => {
    // Test if browser supports our SVG rendering approach
    const testSvgSupport = () => {
      try {
        // Test if rehypeRaw works properly
        const testElement = document.createElement('div');
        testElement.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg"><rect style="fill: red;"></rect></svg>';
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
    // Helper function to fix math formulas
    const fixMathFormulas = (text) => {
      return text
        .replace(/\\\((.*?)\\\)/g, '$$$1$$') // Convert \( \) to $ $
        .replace(/\\\[(.*?)\\\]/g, '$$$$1$$'); // Convert \[ \] to $$ $$
    };

    // If SVG is present, split and render separately
    if (text.includes('<svg')) {
      const parts = [];
      let lastIndex = 0;
      const svgRegex = /<svg[\s\S]*?<\/svg>/g;
      let match;
      let key = 0;

      // Reset regex lastIndex to ensure it starts from beginning
      svgRegex.lastIndex = 0;

      while ((match = svgRegex.exec(text)) !== null) {
        // Text before SVG
        if (match.index > lastIndex) {
          const beforeText = text.slice(lastIndex, match.index);
          if (beforeText.trim()) {
            parts.push(
              <ReactMarkdown
                key={`md-${key++}`}
                remarkPlugins={[remarkGfm, remarkMath]}
                rehypePlugins={[rehypeKatex]}
              >
                {fixMathFormulas(beforeText)}
              </ReactMarkdown>
            );
          }
        }
        // SVG itself
        const sanitizedSVG = sanitizeSVG(match[0]);
        if (sanitizedSVG) {
          // Process LaTeX expressions in the SVG
          const processedSVG = processSVGWithMath(sanitizedSVG);
          parts.push(
            <div
              key={`svg-${key++}`}
              className="svg-container"
              dangerouslySetInnerHTML={{ __html: processedSVG }}
            />
          );
        } else {
          // Fallback if SVG processing fails
          parts.push(
            <div key={`svg-error-${key++}`} className="svg-error">
              [SVG could not be rendered]
            </div>
          );
        }
        lastIndex = svgRegex.lastIndex;
      }
      
      // Text after last SVG - this is the important part
      if (lastIndex < text.length) {
        let afterText = text.slice(lastIndex).trim();
        
        // Fix: Remove any stray markdown artifacts at the beginning
        if (afterText.startsWith('```')) {
          // Remove the opening ``` and any following whitespace/newlines
          afterText = afterText.replace(/^```\s*\n?/, '').trim();
        }
        
        if (afterText) {
          parts.push(
            <ReactMarkdown
              key={`md-${key++}`}
              remarkPlugins={[remarkGfm, remarkMath]}
              rehypePlugins={[rehypeKatex]}
            >
              {fixMathFormulas(afterText)}
            </ReactMarkdown>
          );
        }
      }
      return <div className="message-content">{parts}</div>;
    }

    // No SVG, render as markdown
    return (
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
      >
        {fixMathFormulas(text)}
      </ReactMarkdown>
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