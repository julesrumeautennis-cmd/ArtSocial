import { defineConfig } from '@playwright/test'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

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
    env: { PORT: String(port), HOST: '127.0.0.1', ARTSOCIAL_DATA_DIR: join(tmpdir(), 'artsocial-browser-' + process.pid) },
    url: 'http://127.0.0.1:' + port + '/api/health', reuseExistingServer: false, timeout: 30000,
  }
})
