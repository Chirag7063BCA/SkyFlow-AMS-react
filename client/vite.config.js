import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const rootDir = path.dirname(fileURLToPath(import.meta.url))
const certPath = path.resolve(rootDir, '../certs/skyflow-dev.pem')
const keyPath = path.resolve(rootDir, '../certs/skyflow-dev-key.pem')
const hasTrustedCert = fs.existsSync(certPath) && fs.existsSync(keyPath)

function detectLanIp() {
  const nets = os.networkInterfaces()
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal && !net.address.startsWith('169.254.')) {
        return net.address
      }
    }
  }
  return 'localhost'
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  define: {
    __SKYFLOW_LAN_HOST__: JSON.stringify(detectLanIp()),
  },
  // Expose Vite dev server on local Wi-Fi / hotspot for mobile QR scanning
  server: {
    host: '0.0.0.0',
    ...(hasTrustedCert
      ? {
          https: {
            cert: fs.readFileSync(certPath),
            key: fs.readFileSync(keyPath),
          },
        }
      : {}),
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
        timeout: 15000,
        headers: {
          origin: 'http://localhost:5173',
        },
      },
    },
  },
})
