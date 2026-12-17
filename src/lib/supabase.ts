import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase configuration. Check your environment variables.');
}

// The preview sandbox occasionally drops outbound connections ("Failed to fetch").
// Retry transient network failures a few times with a short backoff so the UI
// recovers on its own instead of showing an empty page.
async function retryingFetch(input: RequestInfo | URL, init?: RequestInit, attempt = 1): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (err) {
    if (attempt >= 4) throw err;
    const isTransient = err instanceof TypeError; // network-level failure
    if (!isTransient) throw err;
    await new Promise((r) => setTimeout(r, 400 * attempt));
    return retryingFetch(input, init, attempt + 1);
  }
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  global: {
    fetch: retryingFetch,
  },
});
