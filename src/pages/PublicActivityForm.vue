<script setup>
import { ref, onMounted } from 'vue'
import { supabase } from '@/lib/supabase'
import {
  Dumbbell,
  CheckCircle,
  Loader2,
  User,
  FileText,
  Clock,
  Calendar
} from 'lucide-vue-next'
import ThemeToggle from '@/components/ThemeToggle.vue'

const coaches = ref([])
const loading = ref(false)
const loadingCoaches = ref(true)
const success = ref(false)
const error = ref('')

const form = ref({
  coach_id: '',
  reason: '',
  activity_date: new Date().toISOString().split('T')[0],
  start_time: ''
})

async function loadCoaches() {
  loadingCoaches.value = true
  const { data, error: err } = await supabase
    .from('coaches')
    .select('id, full_name, type')
    .eq('status', 'approved')
    .order('full_name')
  if (!err) coaches.value = data || []
  loadingCoaches.value = false
}

async function handleSubmit() {
  if (!form.value.coach_id || !form.value.reason.trim() || !form.value.start_time || !form.value.activity_date) {
    error.value = 'Completa todos los campos'
    return
  }

  loading.value = true
  error.value = ''

  try {
    const { error: err } = await supabase
      .from('activities')
      .insert({
        coach_id: form.value.coach_id,
        reason: form.value.reason.trim(),
        activity_date: form.value.activity_date,
        start_time: form.value.start_time
      })

    if (err) throw err
    success.value = true
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

function resetForm() {
  form.value = {
    coach_id: '',
    reason: '',
    activity_date: new Date().toISOString().split('T')[0],
    start_time: ''
  }
  success.value = false
  error.value = ''
}

onMounted(loadCoaches)
</script>

<template>
  <div class="public-page">
    <div class="theme-corner">
      <ThemeToggle />
    </div>
    <div class="public-card">
      <!-- Header -->
      <div class="public-header">
        <div class="public-icon">
          <Dumbbell :size="32" />
        </div>
        <h1>GYM<span>Panel</span></h1>
        <p>Registro de Actividad</p>
      </div>

      <!-- Success -->
      <div v-if="success" class="success-state">
        <CheckCircle :size="64" class="success-icon" />
        <h2>Actividad Registrada</h2>
        <p>Tu actividad ha sido registrada exitosamente y sera visible en el calendario.</p>
        <button class="btn btn-primary btn-lg" @click="resetForm">
          Registrar otra actividad
        </button>
      </div>

      <!-- Form -->
      <form v-else @submit.prevent="handleSubmit" class="public-form">
        <div v-if="error" class="alert alert-error">
          {{ error }}
        </div>

        <div class="form-group">
          <label class="form-label">
            <User :size="14" />
            Coach / Atleta
          </label>
          <select v-model="form.coach_id" class="form-select" :disabled="loadingCoaches">
            <option value="" disabled>
              {{ loadingCoaches ? 'Cargando...' : 'Selecciona tu nombre' }}
            </option>
            <option v-for="coach in coaches" :key="coach.id" :value="coach.id">
              {{ coach.full_name }} ({{ coach.type === 'coach' ? 'Coach' : 'Atleta' }})
            </option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">
            <FileText :size="14" />
            Motivo de la actividad
          </label>
          <textarea
            v-model="form.reason"
            class="form-textarea"
            placeholder="Describe la actividad que realizaras..."
            rows="3"
          />
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">
              <Calendar :size="14" />
              Fecha
            </label>
            <input
              v-model="form.activity_date"
              type="date"
              class="form-input"
            />
          </div>

          <div class="form-group">
            <label class="form-label">
              <Clock :size="14" />
              Hora de inicio
            </label>
            <input
              v-model="form.start_time"
              type="time"
              class="form-input"
            />
          </div>
        </div>

        <button
          type="submit"
          class="btn btn-primary btn-lg submit-btn"
          :disabled="loading"
        >
          <Loader2 v-if="loading" :size="18" class="spin" />
          {{ loading ? 'Registrando...' : 'Registrar Actividad' }}
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.public-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-md);
  background: var(--gray-50);
}

.public-card {
  width: 100%;
  max-width: 500px;
  background: var(--white);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-xl);
  padding: var(--space-2xl);
  box-shadow: var(--shadow-lg);
}

.public-header {
  text-align: center;
  margin-bottom: var(--space-xl);
}

.public-icon {
  width: 56px;
  height: 56px;
  background: var(--primary);
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--white);
  margin: 0 auto var(--space-md);
  box-shadow: var(--shadow-glow);
}

.public-header h1 {
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--text-primary);
}

.public-header h1 span {
  color: var(--primary);
}

.public-header p {
  color: var(--text-muted);
  font-size: 0.9rem;
  margin-top: var(--space-xs);
}

.public-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.form-label {
  display: flex;
  align-items: center;
  gap: 6px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-md);
}

.submit-btn {
  width: 100%;
  margin-top: var(--space-sm);
}

.success-state {
  text-align: center;
  padding: var(--space-xl) 0;
}

.success-icon {
  color: var(--primary);
  margin: 0 auto var(--space-md);
}

.success-state h2 {
  color: var(--text-primary);
  font-size: 1.25rem;
  margin-bottom: var(--space-sm);
}

.success-state p {
  color: var(--text-muted);
  margin-bottom: var(--space-xl);
  font-size: 0.9rem;
}

.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.theme-corner {
  position: fixed;
  top: var(--space-md);
  right: var(--space-md);
  z-index: 10;
}

@media (max-width: 480px) {
  .public-card {
    padding: var(--space-lg);
  }

  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>
