export const getApiUrl = () => {
  // If Vite env variable is explicitly set to a non-empty value, use it
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && envUrl.length > 0) {
    return envUrl;
  }
  
  const { hostname, protocol, port } = window.location;
  
  // Detect local environments (localhost, loopback, or private local network IP addresses)
  const isLocalOrIP = hostname === 'localhost' || 
                      hostname === '127.0.0.1' || 
                      /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(hostname) ||
                      hostname.endsWith('.local');
                      
  if (isLocalOrIP) {
    // If running local development, frontend dev server is on port 5173/5050 and backend is on port 5000.
    return `${protocol}//${hostname}:5000`;
  }
  
  // Remote production/staging server (backend is hosted on same origin/domain via proxy/server)
  return window.location.origin;
};

export const API_URL = getApiUrl();
