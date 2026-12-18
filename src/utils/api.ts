const configuredApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');

export function getApiBaseUrl(): string {
  return configuredApiBaseUrl;
}

export function apiUrl(path: string): string {
  if (!configuredApiBaseUrl) return path;
  return `${configuredApiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

export function hasConfiguredOnlineApi(): boolean {
  return Boolean(configuredApiBaseUrl);
}
