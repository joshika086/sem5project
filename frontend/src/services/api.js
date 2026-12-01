import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

export function getStoredToken() {
  return localStorage.getItem('grv_token') || sessionStorage.getItem('grv_token');
}

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const isAuthEndpoint = error.config?.url?.includes('/auth/login');
      if (!isAuthEndpoint) {
        localStorage.removeItem('grv_token');
        localStorage.removeItem('grv_user');
        sessionStorage.removeItem('grv_token');
        sessionStorage.removeItem('grv_user');
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
};

export const publicApi = {
  getDepartments: () => api.get('/public/departments'),
  trackComplaint: (code) => api.get(`/public/track/${encodeURIComponent(code)}`),
};

export const complaintApi = {
  submit: (formData) => api.post('/complaints', formData),
  getStats: () => api.get('/complaints/stats'),
  getMyComplaints: (params) => api.get('/complaints/my', { params }),
  getDetail: (id) => api.get(`/complaints/${id}`),
  addRemark: (id, remarkText) => api.post(`/complaints/${id}/remarks`, { remarkText }),
  submitFeedback: (id, data) => api.post(`/complaints/${id}/feedback`, data),
  downloadAttachment: (attachmentId) =>
    api.get(`/attachments/${attachmentId}`, { responseType: 'blob' }),
};

export const aiApi = {
  classify: (description, location) => api.post('/ai/classify', { description, location }),
  checkDuplicates: (payload) => api.post('/ai/check-duplicates', payload),
  chatbot: (message) => api.post('/ai/chatbot', { message }),
};

export const notificationApi = {
  getAll: () => api.get('/notifications'),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
};

export const officerApi = {
  getStats: () => api.get('/officer/stats'),
  getComplaints: (params) => api.get('/officer/complaints', { params }),
  updateStatus: (id, data) => api.put(`/officer/complaints/${id}/status`, data),
  updateStatusWithProof: (id, formData) => api.post(`/officer/complaints/${id}/update`, formData),
};

export const adminApi = {
  getStats: () => api.get('/admin/stats'),
  getComplaints: (params) => api.get('/admin/complaints', { params }),
  assignComplaint: (id, data) => api.put(`/admin/complaints/${id}/assign`, data),
  updateStatus: (id, data) => api.put(`/admin/complaints/${id}/status`, data),
  escalateComplaint: (id, data) => api.post(`/admin/complaints/${id}/escalate`, data),
  checkOverdue: () => api.post('/admin/complaints/check-overdue'),
  getDepartments: () => api.get('/admin/departments'),
  createDepartment: (data) => api.post('/admin/departments', data),
  updateDepartment: (id, data) => api.put(`/admin/departments/${id}`, data),
  getOfficers: () => api.get('/admin/officers'),
  createOfficer: (data) => api.post('/admin/officers', data),
  updateOfficer: (id, data) => api.put(`/admin/officers/${id}`, data),
  getCitizens: () => api.get('/admin/users'),
  toggleUserActive: (id) => api.put(`/admin/users/${id}/toggle-active`),
  getAnalytics: () => api.get('/admin/analytics'),
  exportCsv: () => api.get('/admin/reports/csv', { responseType: 'blob' }),
};

export default api;
