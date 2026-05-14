/**
 * API Service — Axios instance with error handling and JWT interceptor.
 * All backend API calls go through this module.
 */

import axios from 'axios';

// Base API instance
const api = axios.create({
  baseURL: '/api',
  timeout: 60000, // 60s timeout for OCR processing
  headers: { 'Content-Type': 'application/json' },
});

// --- Request interceptor: attach JWT token ---
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('vp_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// --- Response interceptor: handle errors ---
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.error 
      || error.response?.data?.detail 
      || error.message 
      || 'An unexpected error occurred';
    
    const status = error.response?.status;

    // Auto-logout on 401
    if (status === 401 && localStorage.getItem('vp_token')) {
      localStorage.removeItem('vp_token');
      localStorage.removeItem('vp_user');
      window.location.href = '/login';
    }

    return Promise.reject({ message, status });
  }
);

// ============================================
// Upload APIs
// ============================================

export const uploadFile = async (file, onProgress) => {
  const formData = new FormData();
  formData.append('file', file);

  return api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress) {
        onProgress(Math.round((e.loaded * 100) / e.total));
      }
    },
  });
};

export const uploadMultipleFiles = async (files) => {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));

  return api.post('/upload/multiple', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

// ============================================
// OCR APIs
// ============================================

export const getOcrStatus = async (docId) => {
  return api.get(`/ocr/status/${docId}`);
};

export const getOcrResult = async (docId) => {
  return api.get(`/ocr/result/${docId}`);
};

/**
 * Poll OCR status until completed or failed.
 * Returns the final result.
 */
export const pollOcrResult = (docId, onStatusChange, intervalMs = 1500) => {
  return new Promise((resolve, reject) => {
    const poll = async () => {
      try {
        const res = await getOcrStatus(docId);
        const status = res.data.status;
        
        if (onStatusChange) onStatusChange(status);

        if (status === 'completed') {
          const result = await getOcrResult(docId);
          resolve(result);
        } else if (status === 'failed') {
          reject({ message: res.data.error_message || 'OCR processing failed' });
        } else {
          setTimeout(poll, intervalMs);
        }
      } catch (err) {
        reject(err);
      }
    };
    poll();
  });
};

// ============================================
// History APIs
// ============================================

export const getHistory = async (page = 1, limit = 10) => {
  return api.get(`/history?page=${page}&limit=${limit}`);
};

export const deleteDocument = async (docId) => {
  return api.delete(`/history/${docId}`);
};

// ============================================
// Export APIs
// ============================================

export const exportDocument = async (docId, format = 'txt') => {
  const response = await axios.get(`/api/export/${docId}?format=${format}`, {
    responseType: 'blob',
    headers: {
      Authorization: `Bearer ${localStorage.getItem('vp_token') || ''}`,
    },
  });

  // Create download link
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `ocr_result.${format}`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

// ============================================
// AI APIs
// ============================================

export const processAI = async (docId) => {
  return api.post(`/ai/process/${docId}`);
};

// ============================================
// Auth APIs
// ============================================

export const register = async (email, username, password) => {
  return api.post('/auth/register', { email, username, password });
};

export const login = async (email, password) => {
  return api.post('/auth/login', { email, password });
};

export const getMe = async () => {
  return api.get('/auth/me');
};

// ============================================
// Health Check
// ============================================

export const healthCheck = async () => {
  return api.get('/health');
};

export default api;
