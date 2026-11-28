// Resets a Supabase demo instance: removes user-created content, re-queues demo messages.
// Server-side only: needs the service-role key, which must never reach the browser.
// Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/demo-reset.mjs
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}
const { error } = await createClient(url, key).rpc('admin_reset_demo');
if (error) {
  console.error('Reset failed:', error.message);
  process.exit(1);
}
console.log('Demo data reset.');
