import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const profile = ref(null)
  const loading = ref(true)
  const initialized = ref(false)

  const isAuthenticated = computed(() => !!user.value)
  const isSuperAdmin = computed(() => profile.value?.role === 'super_admin')

  let visibilityHandlerAttached = false

  async function fetchProfile() {
    if (!user.value) return
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.value.id)
        .maybeSingle()
      if (error) throw error
      profile.value = data
    } catch (err) {
      console.error('Error fetching profile:', err)
    }
  }

  function attachVisibilityHandler() {
    if (visibilityHandlerAttached || typeof document === 'undefined') return
    visibilityHandlerAttached = true

    // Pause/resume Supabase's auto-refresh timer based on tab visibility.
    // Background tabs throttle setTimeout, which is what was leaving the
    // auth lock in a half-refreshed state and hanging subsequent queries.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        supabase.auth.startAutoRefresh().catch(() => {})
      } else {
        supabase.auth.stopAutoRefresh().catch(() => {})
      }
    })
  }

  async function init() {
    if (initialized.value) return
    loading.value = true

    try {
      const { data, error } = await supabase.auth.getSession()
      if (error) console.error('getSession error:', error)
      user.value = data?.session?.user ?? null

      if (user.value) {
        await fetchProfile()
      }

      // IMPORTANT: the callback must NOT be async and must NOT await
      // any supabase call synchronously — the auth library holds a lock
      // during the callback and any awaited supabase query will deadlock.
      // We defer async work with setTimeout(0).
      supabase.auth.onAuthStateChange((event, session) => {
        const nextUser = session?.user ?? null

        if (event === 'SIGNED_OUT') {
          user.value = null
          profile.value = null
          return
        }

        if (event === 'TOKEN_REFRESHED') {
          // Only update the user reference; do NOT refetch profile here.
          user.value = nextUser
          return
        }

        // SIGNED_IN, INITIAL_SESSION, USER_UPDATED
        user.value = nextUser
        if (nextUser) {
          setTimeout(() => {
            fetchProfile()
          }, 0)
        } else {
          profile.value = null
        }
      })

      attachVisibilityHandler()
    } finally {
      initialized.value = true
      loading.value = false
    }
  }

  async function login(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    user.value = data.user
    await fetchProfile()
  }

  async function logout() {
    try {
      await supabase.auth.signOut()
    } finally {
      user.value = null
      profile.value = null
    }
  }

  return {
    user,
    profile,
    loading,
    initialized,
    isAuthenticated,
    isSuperAdmin,
    init,
    login,
    logout,
    fetchProfile,
  }
})
