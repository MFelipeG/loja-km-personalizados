const DEFAULT_BACKEND_URL = 'https://loja-km-personalizados.onrender.com';

export function getApiBaseUrl() {
  if (typeof window === 'undefined') return '';
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    return '';
  }
  if (host.endsWith('.onrender.com')) {
    return '';
  }
  return import.meta.env.VITE_API_URL || DEFAULT_BACKEND_URL;
}

export function apiUrl(path) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${cleanPath}`;
}

export function resolveAssetUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  ) {
    return trimmed;
  }
  if (
    trimmed.startsWith('/assets/') ||
    trimmed === '/uploads/cleyson-1.jpg' ||
    trimmed === '/uploads/cleyson-2.jpg'
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/uploads/')) {
    return `${getApiBaseUrl()}${trimmed}`;
  }
  return trimmed;
}
