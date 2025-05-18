import { API_BASE_URL } from '../config/constants';

export const streamService = {
  streamMessage: (messageId, token, onMessage, onError, onComplete) => {
    console.log('token:', token);
    const eventSource = new EventSource(
      `${API_BASE_URL}/chat/stream/${messageId}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        withCredentials: true
      }
    );

    eventSource.onmessage = (event) => {
      const data = event.data;
      
      if (data === '[DONE]') {
        eventSource.close();
        onComplete && onComplete();
        return;
      }

      // Check if the data starts with "error:"
      if (data.startsWith('error:')) {
        const errorMessage = data.substring(6).trim(); // Remove "error: " prefix
        eventSource.close();
        onError && onError(new Error(errorMessage));
        return;
      }

      onMessage && onMessage(data);
    };

    eventSource.onerror = (error) => {
      eventSource.close();
      onError && onError(error);
    };

    // Return a cleanup function
    return () => {
      eventSource.close();
    };
  }
}; 