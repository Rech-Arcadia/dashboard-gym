import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '@/lib/supabase'
import { executeWithRetry } from '@/lib/query-retry'

export const useCoachesStore = defineStore('coaches', () => {
  const coaches = ref([])
  const loading = ref(false)
  const error = ref(null)

  async function fetchCoaches() {
    loading.value = true
    error.value = null
    try {
      const data = await executeWithRetry(async (signal) => {
        const { data, error } = await supabase
          .from('coaches')
          .select('*')
          .order('created_at', { ascending: false })
          .abortSignal(signal)
        if (error) throw error
        return data || []
      })
      coaches.value = data
    } catch (err) {
      console.error('Error fetching coaches:', err)
      error.value = err.message
      coaches.value = []
    } finally {
      loading.value = false
    }
  }

  async function fetchApprovedCoaches() {
    return executeWithRetry(async (signal) => {
      const { data, error } = await supabase
        .from('coaches')
        .select('id, full_name, type')
        .eq('status', 'approved')
        .order('full_name')
        .abortSignal(signal)
      if (error) throw error
      return data || []
    })
  }

  async function createCoach(coach) {
    const data = await executeWithRetry(async (signal) => {
      const { data, error } = await supabase
        .from('coaches')
        .insert(coach)
        .select()
        .single()
        .abortSignal(signal)
      if (error) throw error
      return data
    })
    coaches.value.unshift(data)
    return data
  }

  async function updateCoach(id, updates) {
    const data = await executeWithRetry(async (signal) => {
      const { data, error } = await supabase
        .from('coaches')
        .update(updates)
        .eq('id', id)
        .select()
        .single()
        .abortSignal(signal)
      if (error) throw error
      return data
    })
    const index = coaches.value.findIndex((c) => c.id === id)
    if (index !== -1) coaches.value[index] = data
    return data
  }

  async function deleteCoach(id) {
    await executeWithRetry(async (signal) => {
      const { error } = await supabase
        .from('coaches')
        .delete()
        .eq('id', id)
        .abortSignal(signal)
      if (error) throw error
    })
    coaches.value = coaches.value.filter((c) => c.id !== id)
  }

  return {
    coaches,
    loading,
    error,
    fetchCoaches,
    fetchApprovedCoaches,
    createCoach,
    updateCoach,
    deleteCoach,
  }
})
