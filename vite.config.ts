import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { nitro } from 'nitro/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  server: {
    port: 3000,
    host: true,
  },
  resolve: {
    tsconfigPaths: true,
  },
  worker: {
    format: 'es',
  },
  plugins: [
    tailwindcss(),
    tanstackStart(),
    nitro({
      cloudflare: {
        wrangler: {
          name: 'vivavoice',
          compatibility_flags: ['nodejs_compat'],
          observability: {
            enabled: true,
            traces: {
              enabled: true,
            },
          },
        },
      },
    }),
    viteReact(),
  ],
})
