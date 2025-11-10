import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import {hostname} from "./src/services/axiosConfig";
// https://vitejs.dev/config/
const wsurlfromhostname=hostname.replace('http','ws')
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      "/api": {
        target: hostname,
        changeOrigin: true,
        secure: false, // Allow self-signed certificates
        // Add headers to bypass ngrok warning page
        configure: (proxy, options) => {
          proxy.on('proxyReq', (proxyReq, req, res) => {
            // Add ngrok bypass header
            proxyReq.setHeader('ngrok-skip-browser-warning', 'true');
            console.log('Proxying request to:', proxyReq.path);
          });
          proxy.on('error', (err, req, res) => {
            console.error('Proxy error:', err);
          });
        }
      },
      // Proxy for WebSocket connections
      "/ws": {
        target: wsurlfromhostname,
        ws: true, // Enable WebSocket proxying
        changeOrigin: true,
        secure: false,
        configure: (proxy, options) => {
          proxy.on('proxyReqWs', (proxyReq, req, socket, options, head) => {
            console.log('Proxying WebSocket to:', proxyReq.path);
          });
        }
      }
    },
  },
});
