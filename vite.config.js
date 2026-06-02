import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  const envApiUrl = env.VITE_API_URL;
  
  // Only override define when VITE_API_URL is explicitly set in .env
  // When not set, default to "" (empty string) so template literals like
  // `${import.meta.env.VITE_API_URL}/api/...` become `/api/...` (relative path).
  // This ensures same-origin requests in production (no CORS issues).
  const defineConf = { 
    'import.meta.env.VITE_API_URL': JSON.stringify(envApiUrl || '') 
  };

  return {
    plugins: [react()],
    define: defineConf,
    build: {
      sourcemap: false, // Disable source maps to hide source code in DevTools
      minify: 'terser', // Use terser for better minification
      outDir: 'dist',
      emptyOutDir: true,
      rollupOptions: {
        output: {
          manualChunks: undefined,
        },
      },
    },
    server: {
      host: '0.0.0.0', // Listen on all local IPs
      //port: 5050,
      allowedHosts: ['localhost', 'ticket.tutelartechlabs.com', 'tutelartechlabs.com']
    }
  };
});
