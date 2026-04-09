import type { NextConfig } from 'next'

// Para soportar múltiples orígenes dinámicamente, usar un middleware de Next.js.
// Por ahora solo se necesita localhost:3000 (prototipoSS en desarrollo).
const CORS_ORIGIN = 'http://localhost:3000'

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: CORS_ORIGIN },
          { key: 'Access-Control-Allow-Methods', value: 'GET,POST,OPTIONS' },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization',
          },
        ],
      },
    ]
  },
}

export default nextConfig
