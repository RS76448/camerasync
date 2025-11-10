import axios from 'axios';

// Configuration for API calls
const USE_NGROK = false; // Toggle between ngrok and localhost
const NGROK_HOSTNAME = 'emory-unhit-proceedingly.ngrok-free.dev';
const LOCAL_HOSTNAME = 'http://localhost:5000';

// Get base URL based on environment
export const getBaseURL = () => {
  if (USE_NGROK) {
    return `https://${NGROK_HOSTNAME}`;
  }
  return LOCAL_HOSTNAME;
};

// Create axios instance with default config
const axiosInstance = axios.create({
  baseURL: getBaseURL(),
  timeout: 30000, // 30 seconds
  headers: {
    'Content-Type': 'application/json',
    // Critical: Bypass ngrok warning page
    'ngrok-skip-browser-warning': 'true',
  }
});

// Request interceptor - add headers to every request
axiosInstance.interceptors.request.use(
  (config) => {
    console.log('API Request:', config.method?.toUpperCase(), config.url);
    
    // Ensure ngrok bypass header is always present
    config.headers['ngrok-skip-browser-warning'] = 'true';
    
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors
axiosInstance.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.status, error.response?.data || error.message);
    
    // Handle specific errors
    if (error.response?.status === 403) {
      console.error('❌ 403 Forbidden - ngrok warning page might be blocking. Click "Visit Site" in ngrok first!');
    } else if (error.response?.status === 502) {
      console.error('❌ 502 Bad Gateway - Backend server might be down');
    } else if (error.code === 'ECONNABORTED') {
      console.error('❌ Request timeout - Check your network connection');
    } else if (error.code === 'ERR_NETWORK') {
      console.error('❌ Network error - Check if backend is running and ngrok tunnel is active');
    }
    
    return Promise.reject(error);
  }
);

// Export configured axios instance
export default axiosInstance;

// Export hostname for backward compatibility
export const hostname = getBaseURL();

// Export headers object for backward compatibility
export const headers = {
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true',
};

