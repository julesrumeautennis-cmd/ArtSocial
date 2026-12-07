import { spawnSync } from 'node:child_process'
import { testAccountConfig } from '../tests/accounts.ts'

// All three stages share the isolated stack, even when a developer uses .env.local
// to point the normal Vite server at a different project.
const { url, publicKey, secretKey } = testAccountConfig()
const env = { ...process.env, SUPABASE_URL: url, VITE_SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: publicKey,
  VITE_SUPABASE_PUBLISHABLE_KEY: publicKey, ARTSOCIAL_TEST_SUPABASE_URL: url,
  ARTSOCIAL_TEST_SUPABASE_PUBLISHABLE_KEY: publicKey, ARTSOCIAL_TEST_SUPABASE_SECRET_KEY: secretKey }
for (const script of ['test', 'build', 'test:e2e']) {
  const result = spawnSync('npm', ['run', script], { stdio: 'inherit', env })
  if (result.status !== 0) process.exit(result.status ?? 1)
}
