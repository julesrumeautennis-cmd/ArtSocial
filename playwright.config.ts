import { defineConfig } from '@playwright/test'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { testAccountConfig } from './tests/accounts.ts'

const { url, publicKey } = testAccountConfig()
const port = Number(process.env.ARTSOCIAL_TEST_PORT || 4291)
export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: false,
  workers: 1,
  timeout: 110000,
  expect: { timeout: 12000 },
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:' + port, viewport: { width: 1400, height: 900 },
    trace: 'retain-on-failure', screenshot: 'only-on-failure', reducedMotion: 'reduce',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } },
  webServer: {
    command: 'node server/index.ts',
    env: { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: publicKey, VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: publicKey, PORT: String(port), HOST: '127.0.0.1', ARTSOCIAL_DATA_DIR: join(tmpdir(), 'artsocial-browser-' + process.pid) },
    url: 'http://127.0.0.1:' + port + '/api/health', reuseExistingServer: false, timeout: 30000,
  }
})
