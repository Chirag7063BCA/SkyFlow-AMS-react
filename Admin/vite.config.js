import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const rootDir = path.dirname(fileURLToPath(import.meta.url))
const certPath = path.resolve(rootDir, '../certs/skyflow-dev.pem')
const keyPath = path.resolve(rootDir, '../certs/skyflow-dev-key.pem')
const hasTrustedCert = fs.existsSync(certPath) && fs.existsSync(keyPath)

// https://vite.dev/config/
export default defineConfig({
  plugins: hasTrustedCert ? [react()] : [react(), basicSsl()],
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
          origin: 'http://localhost:5174',
        },
      },
    },
  },
})
