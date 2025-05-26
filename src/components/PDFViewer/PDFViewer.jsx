import React, { useEffect, useState, useRef } from "react";
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';
import './PDFViewer.css';

// Set worker source
pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

const PDFViewer = ({ file, onChatClick }) => {
  const [pdfUrl, setPdfUrl] = useState(null);
  const [selectedText, setSelectedText] = useState("");
  const [showSelectionOverlay, setShowSelectionOverlay] = useState(false);
  const [overlayPosition, setOverlayPosition] = useState({ x: 0, y: 0 });
  const [numPages, setNumPages] = useState(null);
  const [scale, setScale] = useState(1.2);
  const pdfContainerRef = useRef(null);
  const selectionTimeoutRef = useRef(null);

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

  // Handle text selection
  const handleTextSelection = () => {
    if (selectionTimeoutRef.current) {
      clearTimeout(selectionTimeoutRef.current);
    }

    selectionTimeoutRef.current = setTimeout(() => {
      const selection = window.getSelection();
      const text = selection.toString().trim();

      if (text && text.length > 0) {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        const containerRect = pdfContainerRef.current?.getBoundingClientRect();

        if (containerRect) {
          const x = rect.left - containerRect.left + (rect.width / 2);
          const y = rect.top - containerRect.top - 60;

          setSelectedText(text);
          setOverlayPosition({ x, y });
          setShowSelectionOverlay(true);
        }
      } else {
        setShowSelectionOverlay(false);
        setSelectedText("");
      }
    }, 100);
  };

  // Handle clicking outside to close overlay
  const handleClickOutside = (event) => {
    if (showSelectionOverlay && !event.target.closest('.selection-overlay')) {
      setShowSelectionOverlay(false);
      setSelectedText("");
      window.getSelection().removeAllRanges();
    }
  };

  useEffect(() => {
    document.addEventListener('mouseup', handleTextSelection);
    document.addEventListener('click', handleClickOutside);
    
    return () => {
      document.removeEventListener('mouseup', handleTextSelection);
      document.removeEventListener('click', handleClickOutside);
      if (selectionTimeoutRef.current) {
        clearTimeout(selectionTimeoutRef.current);
      }
    };
  }, [showSelectionOverlay]);

  const handleExplain = () => {
    if (onChatClick && selectedText) {
      onChatClick(selectedText);
      setShowSelectionOverlay(false);
      setSelectedText("");
      window.getSelection().removeAllRanges();
    }
  };

  const handleZoomIn = () => {
    setScale(prevScale => Math.min(prevScale + 0.1, 3));
  };

  const handleZoomOut = () => {
    setScale(prevScale => Math.max(prevScale - 0.1, 0.5));
  };

  const handleResetZoom = () => {
    setScale(1.2);
  };

  if (!file || !pdfUrl) {
    return (
      <div className="pdf-placeholder">
        <p>Awaiting document...</p>
      </div>
    );
  }

  return (
    <div className="pdf-viewer" ref={pdfContainerRef}>
      {/* Zoom Controls */}
      <div className="zoom-controls">
        <button className="zoom-button" onClick={handleZoomOut} title="Zoom Out">
          −
        </button>
        <span className="zoom-level">{Math.round(scale * 100)}%</span>
        <button className="zoom-button" onClick={handleZoomIn} title="Zoom In">
          +
        </button>
        <button className="zoom-button" onClick={handleResetZoom} title="Reset Zoom">
          ⌂
        </button>
      </div>

      {/* PDF Document */}
      <div className="pdf-scroll-container">
        <Document
          file={pdfUrl}
          onLoadSuccess={(pdf) => {
            setNumPages(pdf.numPages);
          }}
        >
          {Array.from(new Array(numPages), (_, index) => (
            <Page
              key={`page_${index + 1}`}
              pageNumber={index + 1}
              scale={scale}
            />
          ))}
        </Document>
      </div>

      {/* Text Selection Overlay */}
      {showSelectionOverlay && (
        <div 
          className="selection-overlay"
          style={{
            position: 'absolute',
            left: `${overlayPosition.x}px`,
            top: `${overlayPosition.y}px`,
            transform: 'translateX(-50%)',
            zIndex: 1000,
          }}
        >
          <div className="selection-actions">
            <button 
              className="action-btn primary"
              onClick={handleExplain}
              title="Ask questions about this text"
            >
              ❓ Ask
            </button>
            <div className="selection-indicator">
              <div className="selection-arrow"></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PDFViewer; 