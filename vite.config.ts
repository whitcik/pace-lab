import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: { license: { fileName: 'THIRD_PARTY_NOTICES.txt' } },
  test: { include: ['src/**/*.test.ts'] },
})
