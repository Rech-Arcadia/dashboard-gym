import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '@/lib/supabase'
import { executeWithRetry } from '@/lib/query-retry'

export const useTasksStore = defineStore('tasks', () => {
  const tasks = ref([])
  const loading = ref(false)
  const error = ref(null)

  async function fetchTasks() {
    loading.value = true
    error.value = null
    try {
      const data = await executeWithRetry(async (signal) => {
        const { data, error } = await supabase
          .from('admin_tasks')
          .select('*')
          .order('task_date', { ascending: true })
          .order('task_time', { ascending: true, nullsFirst: false })
          .abortSignal(signal)
        if (error) throw error
        return data || []
      })
      tasks.value = data
    } catch (err) {
      console.error('Error fetching tasks:', err)
      error.value = err.message
      tasks.value = []
    } finally {
      loading.value = false
    }
  }

  async function fetchTasksByDate(date) {
    return executeWithRetry(async (signal) => {
      const { data, error } = await supabase
        .from('admin_tasks')
        .select('*')
        .eq('task_date', date)
        .order('task_time', { ascending: true, nullsFirst: false })
        .order('created_at')
        .abortSignal(signal)
      if (error) throw error
      return data || []
    })
  }

  async function fetchTasksByMonth(year, month) {
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`
    const endDate = new Date(year, month, 0).toISOString().split('T')[0]
    return executeWithRetry(async (signal) => {
      const { data, error } = await supabase
        .from('admin_tasks')
        .select('*')
        .gte('task_date', startDate)
        .lte('task_date', endDate)
        .abortSignal(signal)
      if (error) throw error
      return data || []
    })
  }

  async function fetchTaskById(id) {
    return executeWithRetry(async (signal) => {
      const { data, error } = await supabase
        .from('admin_tasks')
        .select('*')
        .eq('id', id)
        .maybeSingle()
        .abortSignal(signal)
      if (error) throw error
      return data
    })
  }

  async function createTask(task) {
    const data = await executeWithRetry(async (signal) => {
      const { data, error } = await supabase
        .from('admin_tasks')
        .insert(task)
        .select()
        .single()
        .abortSignal(signal)
      if (error) throw error
      return data
    })
    tasks.value.push(data)
    return data
  }

  async function updateTask(id, updates) {
    const data = await executeWithRetry(async (signal) => {
      const { data, error } = await supabase
        .from('admin_tasks')
        .update(updates)
        .eq('id', id)
        .select()
        .single()
        .abortSignal(signal)
      if (error) throw error
      return data
    })
    const index = tasks.value.findIndex((t) => t.id === id)
    if (index !== -1) tasks.value[index] = data
    return data
  }

  async function deleteTask(id) {
    await executeWithRetry(async (signal) => {
      const { error } = await supabase
        .from('admin_tasks')
        .delete()
        .eq('id', id)
        .abortSignal(signal)
      if (error) throw error
    })
    tasks.value = tasks.value.filter((t) => t.id !== id)
  }

  return {
    tasks,
    loading,
    error,
    fetchTasks,
    fetchTasksByDate,
    fetchTasksByMonth,
    fetchTaskById,
    createTask,
    updateTask,
    deleteTask,
  }
})
