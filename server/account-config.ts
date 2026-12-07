export function accountConfigScript() {
  const config = {
    supabaseUrl: process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '',
    supabasePublishableKey: process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '',
  }
  return 'window.artSocialConfig = ' + JSON.stringify(config) + ';'
}
