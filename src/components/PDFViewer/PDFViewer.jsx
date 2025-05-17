import React, { useEffect, useState, useRef } from "react";
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';
import { useAuth } from '../../context/AuthContext';
import { fileService } from '../../services/file.service';
import { chatService } from '../../services/chat.service';
import ZoomControls from './ZoomControls/ZoomControls';
import ChatButton from './ChatButton/ChatButton';
import './PDFViewer.css';

// Initialize PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

const PDFViewer = ({ file, onChatClick }) => {
  const [pdfUrl, setPdfUrl] = useState(null);
  const [selectedText, setSelectedText] = useState("");
  const [showChat, setShowChat] = useState(false);
  const [chatPosition, setChatPosition] = useState({ x: 0, y: 0 });
  const [numPages, setNumPages] = useState(null);
  const [scale, setScale] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [chatWindowId, setChatWindowId] = useState(null);
  const pdfContainerRef = useRef(null);
  const uploadInProgressRef = useRef(false);
  const { token, setCurrentSession, sessionId } = useAuth();

  // Add effect to log session and chat window IDs
  useEffect(() => {
    console.log('Current Session ID:', sessionId);
    console.log('Current Chat Window ID:', chatWindowId);
  }, [sessionId, chatWindowId]);

  useEffect(() => {
    const uploadFile = async () => {
      if (!file || uploadInProgressRef.current) {
        return;
      }

      uploadInProgressRef.current = true;
      setIsLoading(true);
      setError(null);

      try {
        // First upload the file and get the server response
        const response = await fileService.uploadFile(file, token);
        console.log('File Upload Response:', response);
        
        // Store the sessionId if present
        if (response.session_id) {
          setCurrentSession(response.session_id);
          
          // Create a new chat window
          try {
            const chatWindow = await chatService.createChatWindow(response.session_id, token);
            console.log('Chat Window Created:', chatWindow);
            setChatWindowId(chatWindow._id);
          } catch (chatError) {
            console.error('Failed to create chat window:', chatError);
            // Don't throw here as we still want to show the PDF
          }
        }

        // After successful upload, create the URL for preview
        const url = URL.createObjectURL(file);
        setPdfUrl(url);

        return () => {
          URL.revokeObjectURL(url);
        };
      } catch (err) {
        setError(err.message);
        setPdfUrl(null);
      } finally {
        setIsLoading(false);
        uploadInProgressRef.current = false;
      }
    };

    uploadFile();
  }, [file]);

  const handleTextSelection = (event) => {
    const selection = window.getSelection();
    const text = selection.toString().trim();

    if (text) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      const containerRect = pdfContainerRef.current.getBoundingClientRect();
      const scrollTop = pdfContainerRef.current.scrollTop;

      // Calculate position for the chat button, accounting for scroll position
      const x = rect.left - containerRect.left + (rect.width / 2);
      const y = rect.top - containerRect.top + scrollTop - 30; // 30px above the selection

      setSelectedText(text);
      setChatPosition({ x, y });
      setShowChat(true);
    } else {
      setShowChat(false);
    }
  };

  const handleChatClick = () => {
    if (onChatClick) {
      onChatClick(selectedText);
    }
    setShowChat(false);
  };

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
  };

  const handleZoomIn = () => {
    setScale(prevScale => Math.min(prevScale + 0.1, 3)); // Max zoom 300%
  };

  const handleZoomOut = () => {
    setScale(prevScale => Math.max(prevScale - 0.1, 0.5)); // Min zoom 50%
  };

  const handleResetZoom = () => {
    setScale(1);
  };

  // Handle wheel zoom with Ctrl/Cmd key
  const handleWheel = (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY * -0.01;
      setScale(prevScale => {
        const newScale = prevScale + delta;
        return Math.min(Math.max(newScale, 0.5), 3);
      });
    }
  };

  if (isLoading) {
    return (
      <div className="pdf-placeholder">
        <p>Uploading document...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pdf-placeholder error">
        <p>{error}</p>
      </div>
    );
  }

  if (!file || !pdfUrl) {
    return (
      <div className="pdf-placeholder">
        <p>Awaiting document upload...</p>
      </div>
    );
  }

  return (
    <div 
      className="pdf-viewer" 
      ref={pdfContainerRef}
      onMouseUp={handleTextSelection}
      onWheel={handleWheel}
    >
      <ZoomControls
        scale={scale}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetZoom={handleResetZoom}
      />
      
      {showChat && (
        <ChatButton
          position={chatPosition}
          onClick={handleChatClick}
        />
      )}

      <Document
        file={pdfUrl}
        onLoadSuccess={onDocumentLoadSuccess}
        loading={<div className="loading">Loading PDF...</div>}
        error={<div className="error">Error loading PDF!</div>}
      >
        {Array.from(new Array(numPages), (el, index) => (
          <Page
            key={`page_${index + 1}`}
            pageNumber={index + 1}
            renderTextLayer={true}
            renderAnnotationLayer={true}
            scale={scale}
          />
        ))}
      </Document>
    </div>
  );
};

export default PDFViewer; 