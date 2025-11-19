import axios from 'axios';

const API = (import.meta.env.VITE_API_BASE_URL && import.meta.env.VITE_API_BASE_URL.trim()) || 'http://localhost:5001';
if (!import.meta.env.VITE_API_BASE_URL) {
  // eslint-disable-next-line no-console
  console.warn('VITE_API_BASE_URL is not set. Falling back to http://localhost:5001');
}

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('prep_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor to handle auth errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('prep_token');
      localStorage.removeItem('username');
      window.location.href = '/signup';
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const auth = {
  login: (data) => apiClient.post('/api/auth/login', data),
  register: (data) => apiClient.post('/api/auth/register', data),
  me: () => apiClient.get('/api/auth/me'),
};

// User endpoints
export const user = {
  getProfile: () => apiClient.get('/api/user/me'),
  updateProfile: (data) => apiClient.put('/api/user/me', data),
  getHistory: () => apiClient.get('/api/user/history'),
  uploadResume: (formData) => apiClient.post('/api/user/resume/file', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
  getDashboardData: () => apiClient.get('/api/user/dashboard'),
};

// Interview endpoints
export const interview = {
  getInterview: (id) => apiClient.get(`/api/interviews/${id}`),
  startAI: (data) => apiClient.post('/api/interviews/start-ai', data),
  saveAnswer: (id, data) => apiClient.post(`/api/interviews/${id}/save-answer`, data),
  saveApproach: (id, qid, data) => apiClient.post(`/api/interviews/${id}/questions/${qid}/approach`, data),
  submitInterview: (id, data) => apiClient.post(`/api/interviews/${id}/submit`, data),
  deleteInterview: (id) => apiClient.delete(`/api/interviews/${id}`),
  generateQuestions: (data) => apiClient.post('/api/interviews/generate-questions', data),
  gradeAnswer: (id, data) => apiClient.post(`/api/interviews/${id}/grade`, data),
};

// AI endpoints
export const ai = {
  parseResumePreview: (formData) => apiClient.post('/api/ai/parse-resume-preview', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
};

// Test endpoints (for backward compatibility)
export const test = {
  getTest: (id) => apiClient.get(`/api/tests/${id}`),
  saveProgress: (id, data) => apiClient.patch(`/api/tests/${id}/progress`, data),
};

// Export the configured axios instance for custom requests
export default apiClient;
