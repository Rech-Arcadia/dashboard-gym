import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Main client — manages the logged-in admin session.
// No global fetch override: wrapping fetch globally breaks auth endpoints
// (timeouts leave the internal auth lock held, causing queries to hang
// after tab inactivity). Query-level timeouts live in query-retry.js.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
  },
  realtime: {
    params: { eventsPerSecond: 2 },
  },
})

// Isolated client for creating users without affecting the current session.
// persistSession: false ensures signUp() won't overwrite the admin's session.
export const supabaseAdmin = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
})
