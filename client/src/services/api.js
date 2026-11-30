import axios from 'axios';

const resolveBaseURL = () => {
  const configured = (import.meta.env.VITE_API_URL || '').trim();
  if (!configured) return '/api';
  if (configured.startsWith('/')) return configured.replace(/\/+$/, '') || '/api';
  const withScheme = /^https?:\/\//i.test(configured) ? configured : `https://${configured}`;
  const base = withScheme.replace(/\/+$/, '');
  return base.endsWith('/api') ? base : `${base}/api`;
};

const api = axios.create({
  baseURL: resolveBaseURL(),
  withCredentials: true,
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('leadhunter_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isAuthRoute = error.config?.url?.includes('/auth/');
      if (!isAuthRoute) {
        localStorage.removeItem('leadhunter_token');
        window.dispatchEvent(new Event('leadhunter:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (error) =>
  error?.response?.data?.message || error?.message || 'Something went wrong. Please try again.';

export const downloadExport = async (format, params = {}) => {
  let response;
  try {
    response = await api.get(`/export/${format}`, {
      params,
      responseType: 'blob',
    });
  } catch (error) {
    const data = error.response?.data;
    if (data && typeof data.text === 'function') {
      try {
        const parsed = JSON.parse(await data.text());
        if (parsed?.message) error.response.data = parsed;
      } catch {
        // Keep the original error if the blob is not JSON.
      }
    }
    throw error;
  }

  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/);
  const filename = match ? match[1] : `leadhunter-leads.${format === 'excel' ? 'xlsx' : format}`;
  const blob = new Blob([response.data], {
    type: response.headers['content-type'] || 'application/octet-stream',
  });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1500);
  return { excluded: Number(response.headers['x-excluded-count'] || 0) };
};

export default api;
