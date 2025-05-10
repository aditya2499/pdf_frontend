import axios from 'axios';
import { API_BASE_URL } from '../config/constants';

export const authService = {
  googleLogin: async (token) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/google`, { token });
      return response.data;
    } catch (error) {
      throw error;
    }
  }
}; 