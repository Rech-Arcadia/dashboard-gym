import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '@/lib/supabase'
import { executeWithRetry } from '@/lib/query-retry'

const ACTIVITY_SELECT = `
  *,
  coach:coaches(full_name, type)
`

export const useActivitiesStore = defineStore('activities', () => {
  const activities = ref([])
  const loading = ref(false)
  const error = ref(null)

  async function fetchActivities() {
    loading.value = true
    error.value = null
    try {
      const data = await executeWithRetry(async (signal) => {
        const { data, error } = await supabase
          .from('activities')
          .select(ACTIVITY_SELECT)
          .order('activity_date', { ascending: false })
          .abortSignal(signal)
        if (error) throw error
        return data || []
      })
      activities.value = data
    } catch (err) {
      console.error('Error fetching activities:', err)
      error.value = err.message
      activities.value = []
    } finally {
      loading.value = false
    }
  }

  async function fetchActivitiesByDate(date) {
    return executeWithRetry(async (signal) => {
      const { data, error } = await supabase
        .from('activities')
        .select(ACTIVITY_SELECT)
        .eq('activity_date', date)
        .order('start_time')
        .abortSignal(signal)
      if (error) throw error
      return data || []
    })
  }

  async function fetchActivitiesByMonth(year, month) {
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`
    const endDate = new Date(year, month, 0).toISOString().split('T')[0]
    return executeWithRetry(async (signal) => {
      const { data, error } = await supabase
        .from('activities')
        .select(ACTIVITY_SELECT)
        .gte('activity_date', startDate)
        .lte('activity_date', endDate)
        .order('activity_date')
        .abortSignal(signal)
      if (error) throw error
      return data || []
    })
  }

  async function fetchActivityById(id) {
    return executeWithRetry(async (signal) => {
      const { data, error } = await supabase
        .from('activities')
        .select(ACTIVITY_SELECT)
        .eq('id', id)
        .maybeSingle()
        .abortSignal(signal)
      if (error) throw error
      return data
    })
  }

  async function createActivity(activity) {
    const data = await executeWithRetry(async (signal) => {
      const { data, error } = await supabase
        .from('activities')
        .insert(activity)
        .select(ACTIVITY_SELECT)
        .single()
        .abortSignal(signal)
      if (error) throw error
      return data
    })
    activities.value.unshift(data)
    return data
  }

  async function deleteActivity(id) {
    await executeWithRetry(async (signal) => {
      const { error } = await supabase
        .from('activities')
        .delete()
        .eq('id', id)
        .abortSignal(signal)
      if (error) throw error
    })
    activities.value = activities.value.filter((a) => a.id !== id)
  }

  return {
    activities,
    loading,
    error,
    fetchActivities,
    fetchActivitiesByDate,
    fetchActivitiesByMonth,
    fetchActivityById,
    createActivity,
    deleteActivity,
  }
})
