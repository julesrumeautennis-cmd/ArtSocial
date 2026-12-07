import { accountConfigScript } from '../server/account-config.ts'

export default {
  fetch() {
    return new Response(accountConfigScript(), { headers: { 'Content-Type': 'application/javascript', 'Cache-Control': 'no-store' } })
  },
}
