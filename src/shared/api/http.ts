import axios from 'axios';

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// A late 401 (or success) belongs to the session that sent the request.
let session = 0;
const sessions = new WeakMap<object, number>();
export function nextSession() {
  session++;
}

http.interceptors.request.use((config) => {
  sessions.set(config, session);
  return config;
}, undefined, { synchronous: true });

function obsolete(config: object | undefined) {
  return config && sessions.has(config) && sessions.get(config) !== session;
}

http.interceptors.response.use(
  (response) => {
    if (obsolete(response.config)) throw new axios.CanceledError('Session changed');
    return response;
  },
  (error) => {
    if (obsolete(error.config)) return Promise.reject(new axios.CanceledError('Session changed'));
    const url = error.config?.url ?? '';
    // Only user-initiated operations and private incident requests trigger recovery.
    // Never retry a denied profile, incident detail or automatic eligibility probe.
    if (error.response?.status === 403 && (
      /^\/api\/(incidents\/\d+\/(comments|attachments|assignees|assign|status)|audit\/incidents\/)/.test(url)
      || (error.config?.method !== 'get' && /^\/api\/(incidents|notifications|admin\/emergency)/.test(url))
      || /^\/api\/incidents\/creation-services\/\d+\/assignees/.test(url)
    )) window.dispatchEvent(new CustomEvent('auth:access-denied'));
    if (error.response?.status === 404 && /^\/api\/notifications\/\d+\/read$/.test(url)) {
      window.dispatchEvent(new CustomEvent('auth:access-denied'));
    }
    if (error.response?.status === 401) {
      const isAuthRoute =
        window.location.pathname === '/login' ||
        window.location.pathname === '/signup';
      if (!isAuthRoute) {
        window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);
