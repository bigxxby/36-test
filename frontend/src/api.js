import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
    baseURL: API_BASE,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle 401 errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// Auth
export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    me: () => api.get('/auth/me'),
};

// Projects
export const projectsAPI = {
    list: () => api.get('/projects/'),
    create: (data) => api.post('/projects/', data),
    get: (id) => api.get(`/projects/${id}`),
    update: (id, data) => api.put(`/projects/${id}`, data),
    delete: (id) => api.delete(`/projects/${id}`),
    uploadModel: (id, file) => {
        const formData = new FormData();
        formData.append('file', file);
        return api.post(`/projects/${id}/upload`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
    },
    getModelFileUrl: (id) => {
        const token = localStorage.getItem('token');
        return `${API_BASE}/projects/${id}/model-file?token=${token}`;
    },
    calculate: (id) => api.post(`/projects/${id}/calculate`),
    aiGenerate: (id) => api.post(`/projects/${id}/ai-generate`),
};

export default api;
