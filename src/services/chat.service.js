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
      let buffer = '';
      let streamTimeout;
      
      const processStream = async () => {
        try {
          // Set a timeout for the stream
          streamTimeout = setTimeout(() => {
            console.warn('Stream timeout - closing connection');
            reader.cancel();
            onError && onError(new Error('Stream timeout'));
          }, 300000); // 5 minute timeout
          
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              clearTimeout(streamTimeout);
              onComplete && onComplete();
              break;
            }
            
            // Reset timeout on each chunk received
            clearTimeout(streamTimeout);
            streamTimeout = setTimeout(() => {
              console.warn('Stream timeout - closing connection');
              reader.cancel();
              onError && onError(new Error('Stream timeout'));
            }, 300000);
            
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              const trimmedLine = line.trim();
              if (trimmedLine.startsWith('data: ')) {
                const dataStr = trimmedLine.slice(6);
                try {
                  const data = JSON.parse(dataStr);              
                  switch (data.type) {
                      case 'content':
                          console.log("contentdata: ", data)
                          onMessage && onMessage({
                              type: 'content',
                              text: data.text
                          });
                          break;
                          
                      case 'lesson_plan':
                          console.log("lesson_plan data: ", data)
                          onMessage && onMessage({
                              type: 'lesson_plan',
                              data: data.data
                          });
                          break;
                          
                      case 'tying_it_all_together':
                          console.log("tying_it_all_together data: ", data)
                          onMessage && onMessage({
                              type: 'tying_it_all_together',
                              data: data.data
                          });
                          break;
                          
                      case 'done':
                          console.log("done data: ", data)
                          clearTimeout(streamTimeout);
                          onComplete && onComplete();
                          break;
                          
                      case 'error':
                          console.log("error data: ", data)
                          clearTimeout(streamTimeout);
                          onError && onError(new Error(data.message));
                          break;
                  }
                } catch (error) {
                  // Handle non-JSON data (backwards compatibility)
                  if (dataStr === '[DONE]') {
                    clearTimeout(streamTimeout);
                    onComplete && onComplete();
                  } else if (dataStr && dataStr !== '[ERROR]'){
                    onMessage && onMessage({
                      type: 'content',
                      text: dataStr
                    });
                  }
                }
              }
            }
          }
        } catch (error) {
          clearTimeout(streamTimeout);
          console.error('Stream processing error:', error);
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