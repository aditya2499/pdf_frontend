import React, { useState } from 'react';
import PDFViewer from '../PDFViewer/PDFViewer';
import './DocumentViewer.css';

const DocumentViewer = () => {
  const [selectedFile, setSelectedFile] = useState(null);

  const handleFileChange = (event) => {
    if (event.target.files && event.target.files[0]) {
      setSelectedFile(event.target.files[0]);
    }
  };

  return (
    <div className="document-viewer">
      <div className="upload-section">
        <label className="upload-button">
          <input
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            className="hidden"
          />
          Choose PDF File
        </label>
      </div>
      <div className="pdf-container">
        <PDFViewer file={selectedFile} />
      </div>
    </div>
  );
};

export default DocumentViewer; 