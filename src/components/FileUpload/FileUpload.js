import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import './FileUpload.css';

const BACKEND_URL = 'http://localhost:9000'; // Backend server URL

export const FileUpload = () => {
  const [uploadStatus, setUploadStatus] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { token } = useAuth();  // Get token directly from AuthContext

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

    setIsLoading(true);
    setUploadStatus('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${BACKEND_URL}/files/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,  // Use token directly from AuthContext
        },
        body: formData,
        credentials: 'include', // This will send cookies with the request
      });

      const data = await response.json();

      if (response.ok) {
        setUploadStatus('Your file has been uploaded successfully!');
      } else {
        // Handle specific error messages from backend
        setUploadStatus(data.error || 'Failed to upload file. Please try again.');
      }
    } catch (error) {
      setUploadStatus('Error uploading file. Please try again.');
    } finally {
      setIsLoading(false);
    }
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
    </div>
  );
}; 