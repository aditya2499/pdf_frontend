import { API_BASE_URL } from '../config/constants';

export const fileService = {
  uploadFile: async (file, token, setAuthError) => {
    if (!file) {
      throw new Error('Please select a file');
    }

    // Validate file type
    if (file.type !== 'application/pdf') {
      throw new Error('Please select a PDF file only');
    }

    // Validate filename
    if (file.name.trim() === '') {
      throw new Error('Invalid file name');
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${API_BASE_URL}/files/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
        credentials: 'include',
      });

      if (response.status === 401) {
        setAuthError && setAuthError('Session expired. Please log in again.');
        throw new Error('Session expired. Please log in again.');
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to upload file. Please try again.');
      }

      return data;
    } catch (error) {
      if (error.message) {
        throw error;
      }
      throw new Error('Error uploading file. Please try again.');
    }
  },

  getPdfBySessionId: async (sessionId, token, setAuthError) => {
    try {
      const response = await fetch(`${API_BASE_URL}/files/sessions/${sessionId}/pdf`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      });

      if (response.status === 401) {
        setAuthError && setAuthError('Session expired. Please log in again.');
        throw new Error('Session expired. Please log in again.');
      }

      if (!response.ok) {
        throw new Error('Failed to fetch PDF');
      }

      return await response.blob();
    } catch (error) {
      throw new Error('Error fetching PDF');
    }
  },

  // Add other file-related API calls here in the future
  // For example:
  // getSummary: async (fileId, token) => { ... }
  // getAnalysis: async (fileId, token) => { ... }
}; 