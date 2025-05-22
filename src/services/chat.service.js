import { API_BASE_URL } from '../config/constants';

export const chatService = {
  createChatWindow: async (sessionId, token, setAuthError) => {
    try {
      const response = await fetch(`${API_BASE_URL}/chat/windows`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Origin': window.location.origin
        },
        credentials: 'include',
        body: JSON.stringify({
          session_id: sessionId,
          name: "PDF Analysis Chat",
          window_type: "basic"
        })
      });
      if (response.status === 401) {
        setAuthError && setAuthError('Session expired. Please log in again.');
        throw new Error('Session expired. Please log in again.');
      }
      if (!response.ok) {
        throw new Error('Failed to create chat window');
      }
      const data = await response.json();
      return data.chat_window;
    } catch (error) {
      throw error;
    }
  },

  sendMessage: async (sessionId, windowId, content, quote, token, onMessage, onError, onComplete, setAuthError) => {
    try {
      const response = await fetch(`${API_BASE_URL}/chat/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Origin': window.location.origin
        },
        credentials: 'include',
        body: JSON.stringify({
          session_id: sessionId,
          window_id: windowId,
          content: content,
          quote: quote || null
        })
      });
      if (response.status === 401) {
        setAuthError && setAuthError('Session expired. Please log in again.');
        throw new Error('Session expired. Please log in again.');
      }
      if (!response.ok) {
        throw new Error('Failed to send message');
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      const processStream = async () => {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              onComplete && onComplete();
              break;
            }
            const chunk = decoder.decode(value, { stream: true });
            if (chunk.startsWith('data: ')) {
              let data = chunk.slice(6); // Remove 'data: ' prefix
              if (data === '[DONE]') {
                onComplete && onComplete();
                continue;
              }
              onMessage && onMessage(data);
            }
          }
        } catch (error) {
          onError && onError(error);
        }
      };
      processStream();
      return response;
    } catch (error) {
      onError && onError(error);
      throw error;
    }
  }
}; 