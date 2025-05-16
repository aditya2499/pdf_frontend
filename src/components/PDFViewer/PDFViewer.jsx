import React, { useEffect, useState, useRef } from "react";
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';
import './PDFViewer.css';

// Initialize PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

const PDFViewer = ({ file }) => {
  const [pdfUrl, setPdfUrl] = useState(null);
  const [selectedText, setSelectedText] = useState("");
  const [showChat, setShowChat] = useState(false);
  const [chatPosition, setChatPosition] = useState({ x: 0, y: 0 });
  const [numPages, setNumPages] = useState(null);
  const [scale, setScale] = useState(1);
  const pdfContainerRef = useRef(null);

  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file);
      setPdfUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    }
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
    console.log("Selected text:", selectedText);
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
      <div className="zoom-controls">
        <button onClick={handleZoomOut} className="zoom-button">
          <span>-</span>
        </button>
        <button onClick={handleResetZoom} className="zoom-button">
          {Math.round(scale * 100)}%
        </button>
        <button onClick={handleZoomIn} className="zoom-button">
          <span>+</span>
        </button>
      </div>
      {showChat && (
        <button
          className="chat-button"
          style={{
            position: 'absolute',
            left: `${chatPosition.x}px`,
            top: `${chatPosition.y}px`,
            transform: 'translateX(-50%)',
          }}
          onClick={handleChatClick}
        >
          Chat
        </button>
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