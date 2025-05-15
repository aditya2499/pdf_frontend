import React, { useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';
import { useAuth } from '../../context/AuthContext';
import { summaryTemplate } from './summaryTemplate';
import './FileUpload.css';

// Initialize PDF.js worker with local file
pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

const BACKEND_URL = 'http://localhost:9000';

export const FileUpload = () => {
  const [uploadStatus, setUploadStatus] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [htmlContent, setHtmlContent] = useState(summaryTemplate);
  const { token } = useAuth();

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) {
      setUploadStatus('Please select a file');
      return;
    }

    // Check if file is PDF
    if (file.type !== 'application/pdf') {
      setUploadStatus('Please select a PDF file only');
      return;
    }

    // Check if filename is empty
    if (file.name.trim() === '') {
      setUploadStatus('Invalid file name');
      return;
    }

    // Create preview URL
    const fileUrl = URL.createObjectURL(file);
    setPreviewUrl(fileUrl);
    setPageNumber(1);

    setIsLoading(true);
    setUploadStatus('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${BACKEND_URL}/files/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
        credentials: 'include',
      });

      const data = await response.json();

      if (response.ok) {
        setUploadStatus('Your file has been uploaded successfully!');
        // In the future, fetch the actual HTML content from the backend
        // const summaryResponse = await fetch(`${BACKEND_URL}/files/summary/${data.fileId}`);
        // const newHtmlContent = await summaryResponse.text();
        // setHtmlContent(newHtmlContent);
      } else {
        setUploadStatus(data.error || 'Failed to upload file. Please try again.');
      }
    } catch (error) {
      setUploadStatus('Error uploading file. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
  };

  const changePage = (offset) => {
    setPageNumber(prevPageNumber => {
      const newPageNumber = prevPageNumber + offset;
      if (newPageNumber >= 1 && newPageNumber <= numPages) {
        return newPageNumber;
      }
      return prevPageNumber;
    });
  };

  const previousPage = (e) => {
    e.preventDefault();
    changePage(-1);
  };
  
  const nextPage = (e) => {
    e.preventDefault();
    changePage(1);
  };

  return (
    <div className="file-upload">
      <input
        type="file"
        accept=".pdf"
        onChange={handleFileUpload}
        id="file-input"
        className="file-input"
        disabled={isLoading}
      />
      <label htmlFor="file-input" className="upload-button">
        {isLoading ? 'Uploading...' : 'Upload Paper'}
      </label>
      
      {uploadStatus && (
        <div className={`upload-status ${uploadStatus.includes('successfully') ? 'success' : 'error'}`}>
          {uploadStatus}
        </div>
      )}

      <div className="content-container">
        {previewUrl ? (
          <div className="pdf-preview">
            <Document
              file={previewUrl}
              onLoadSuccess={onDocumentLoadSuccess}
              loading={<div className="loading">Loading PDF...</div>}
              error={<div className="error">Error loading PDF!</div>}
              options={{
                cMapUrl: 'https://unpkg.com/pdfjs-dist@3.4.120/cmaps/',
                cMapPacked: true,
              }}
            >
              <Page 
                pageNumber={pageNumber}
                width={600}
                renderTextLayer={false}
                renderAnnotationLayer={false}
              />
            </Document>
            
            {numPages && (
              <div className="pdf-navigation">
                <button 
                  onClick={previousPage}
                  disabled={pageNumber <= 1}
                  className="nav-button"
                >
                  Previous
                </button>
                <span className="page-info">
                  Page {pageNumber} of {numPages}
                </span>
                <button 
                  onClick={nextPage}
                  disabled={pageNumber >= numPages}
                  className="nav-button"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="pdf-preview">
            <div className="loading">Upload a PDF to view</div>
          </div>
        )}

        <div 
          className="summary-container"
          dangerouslySetInnerHTML={{ __html: htmlContent }}
        />
      </div>
    </div>
  );
}; 