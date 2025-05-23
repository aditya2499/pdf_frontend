import React, { useEffect, useState, useRef } from "react";
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';
import ZoomControls from './ZoomControls/ZoomControls';
import ChatButton from './ChatButton/ChatButton';
import './PDFViewer.css';
import 'react-pdf/dist/Page/TextLayer.css';
// import "react-pdf/dist/esm/Page/AnnotationLayer.js"; 
// import "react-pdf/dist/esm/Page/TextLayer.js";

// Initialize PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

const PDFViewer = ({ file, onChatClick }) => {
  const [pdfUrl, setPdfUrl] = useState(null);
  const [selectedText, setSelectedText] = useState("");
  const [showChat, setShowChat] = useState(false);
  const [chatPosition, setChatPosition] = useState({ x: 0, y: 0 });
  const [numPages, setNumPages] = useState(null);
  const [scale, setScale] = useState(1);
  const [error, setError] = useState(null);
  const pdfContainerRef = useRef(null);

  useEffect(() => {
    if (!file) {
      setPdfUrl(null);
      return;
    }
    // If file is a File or Blob, create an object URL
    if (file instanceof File || file instanceof Blob) {
      const url = URL.createObjectURL(file);
      setPdfUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } else if (typeof file === 'string') {
      setPdfUrl(file);
    } else {
      setPdfUrl(null);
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

  // function removeTextLayerOffset() {
  //   const textLayers = document.querySelectorAll(".react-pdf__Page__textContent");
  //     textLayers.forEach(layer => {
  //       const { style } = layer;
  //       style.top = "0";
  //       style.left = "0";
  //       style.transform = "";
  //   });
  // }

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
        <p>Awaiting document...</p>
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
      <div style={{ overflow: 'auto', width: '100%', height: '100%' }}>
      {showChat && (
        <ChatButton
          position={chatPosition}
          onClick={handleChatClick}
        />
      )}
      <div className="pdf-scroll-container">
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
              renderAnnotationLayer={false}
              scale={scale}
              // onLoadSuccess={removeTextLayerOffset}
            />
          ))}
        </Document>
      </div>


    </div>
    </div>
  );
};

export default PDFViewer; 