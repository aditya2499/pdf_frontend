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
          name: "PDF Analysis Chat",
          window_type: "basic"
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

  sendMessage: async (sessionId, windowId, content, quote, token, onMessage, onError, onComplete) => {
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
            console.log("value: ", value)
            const chunk = decoder.decode(value, { stream: true });
            console.log("chunk: ", chunk)
            const lines = chunk.split('\n');

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                let data = line.slice(6); // Remove 'data: ' prefix
                // data+="\n"
                if (data === '[DONE]') {
                  onComplete && onComplete();
                  continue;
                }

                onMessage && onMessage(data);
              }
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