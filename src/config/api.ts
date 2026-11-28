const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return RAW_API_BASE ? `${RAW_API_BASE}${normalizedPath}` : normalizedPath;
}

export function isCrossOriginApi(): boolean {
  if (!RAW_API_BASE || typeof window === 'undefined') return false;
  try {
    return new URL(RAW_API_BASE, window.location.origin).origin !== window.location.origin;
  } catch {
    return false;
  }
}
