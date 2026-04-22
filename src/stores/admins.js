import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase, supabaseAdmin } from '@/lib/supabase'
import { executeWithRetry } from '@/lib/query-retry'
import { normalizeEmail } from '@/lib/auth-errors'

export const useAdminsStore = defineStore('admins', () => {
  const admins = ref([])
  const loading = ref(false)
  const error = ref(null)

  async function fetchAdmins() {
    loading.value = true
    error.value = null
    try {
      const data = await executeWithRetry(async (signal) => {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: false })
          .abortSignal(signal)
        if (error) throw error
        return data || []
      })
      admins.value = data
    } catch (err) {
      console.error('Error fetching admins:', err)
      error.value = err.message
      admins.value = []
    } finally {
      loading.value = false
    }
  }

  async function createAdmin(email, password, fullName) {
    const cleanEmail = normalizeEmail(email)

    const { data, error } = await supabaseAdmin.auth.signUp({
      email: cleanEmail,
      password,
      options: { data: { full_name: fullName, role: 'admin' } },
    })
    if (error) throw error

    if (data.user) {
      await executeWithRetry(async (signal) => {
        const { error } = await supabase
          .from('profiles')
          .upsert({
            id: data.user.id,
            email: cleanEmail,
            full_name: fullName,
            role: 'admin',
          })
          .abortSignal(signal)
        if (error) throw error
      })
    }

    await fetchAdmins()
    return data
  }

  async function updateAdmin(id, updates) {
    const data = await executeWithRetry(async (signal) => {
      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', id)
        .select()
        .single()
        .abortSignal(signal)
      if (error) throw error
      return data
    })
    const index = admins.value.findIndex((a) => a.id === id)
    if (index !== -1) admins.value[index] = data
    return data
  }

  async function deleteAdmin(id) {
    await executeWithRetry(async (signal) => {
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', id)
        .abortSignal(signal)
      if (error) throw error
    })
    admins.value = admins.value.filter((a) => a.id !== id)
  }

  return {
    admins,
    loading,
    error,
    fetchAdmins,
    createAdmin,
    updateAdmin,
    deleteAdmin,
  }
})
