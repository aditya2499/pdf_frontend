import React, { useState } from 'react';
import PDFViewer from '../PDFViewer/PDFViewer';
import './MainLayout.css';

const MainLayout = () => {
  const [selectedFile, setSelectedFile] = useState(null);

  const handleFileChange = (event) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedFile(event.target.files[0]);
    }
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
          <PDFViewer file={selectedFile} />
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
              {/* Chat messages will go here */}
            </div>
            <div className="chat-input-container">
              <input
                type="text"
                placeholder="Ask questions..."
                className="chat-input"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MainLayout; 