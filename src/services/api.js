import axios from 'axios';
export const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '/api', timeout: 20000, withCredentials: true });
let csrfPromise;
export function resetCsrfToken() { csrfPromise = undefined; }
api.interceptors.request.use(async config => {
  if (!['get', 'head', 'options'].includes((config.method || 'get').toLowerCase())) {
    csrfPromise ||= api.get('/auth/csrf').then(response => response.data.token).catch(error => { csrfPromise = undefined; throw error; });
    config.headers['X-CSRF-TOKEN'] = await csrfPromise;
  }
  return config;
});
api.interceptors.response.use(response => response, async error => {
  if (error.response?.data?.code === 'CSRF_INVALID' && !error.config._csrfRetried) {
    resetCsrfToken(); error.config._csrfRetried = true; return api.request(error.config);
  }
  return Promise.reject(error);
});
export function apiError(error, fallback = 'The server could not complete your request.') {
  if (!error.response) return 'Cannot connect to the server. Please make sure the backend is running.';
  if (error.response.status === 429) return error.response.data?.message || 'Too many attempts. Please wait a minute and try again.';
  const data = error.response.data;
  return data?.message || (data?.errors ? Object.values(data.errors).flat().join(' ') : fallback);
}
