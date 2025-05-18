import { API_BASE_URL } from '../config/constants';

export const chatService = {
  createChatWindow: async (sessionId, token) => {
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
          name: "PDF Analysis Chat"
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create chat window');
      }

      const data = await response.json();
      return data.chat_window;
    } catch (error) {
      throw error;
    }
  },

  sendMessage: async (sessionId, windowId, content, quote, token) => {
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

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const data = await response.json();
      return {
        message: data.message,
        assistant_message_id: data.assistant_message_id // Assuming the server returns this in the response
      };
    } catch (error) {
      throw error;
    }
  }
}; 