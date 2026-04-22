<script setup>
import { ref } from 'vue'
import { supabase } from '@/lib/supabase'
import {
  Dumbbell,
  CheckCircle,
  Loader2,
  UserPlus
} from 'lucide-vue-next'
import ThemeToggle from '@/components/ThemeToggle.vue'

const loading = ref(false)
const success = ref(false)
const error = ref('')

const form = ref({
  full_name: '',
  sex: 'masculino',
  type: 'coach'
})

async function handleSubmit() {
  if (!form.value.full_name.trim()) {
    error.value = 'El nombre es requerido'
    return
  }

  loading.value = true
  error.value = ''

  try {
    const { error: err } = await supabase
      .from('coaches')
      .insert({
        full_name: form.value.full_name.trim(),
        sex: form.value.sex,
        type: form.value.type,
        status: 'pending'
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
  form.value = { full_name: '', sex: 'masculino', type: 'coach' }
  success.value = false
  error.value = ''
}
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
        <p>Registro de Coach / Atleta</p>
      </div>

      <!-- Success -->
      <div v-if="success" class="success-state">
        <CheckCircle :size="64" class="success-icon" />
        <h2>Registro Enviado</h2>
        <p>Tu registro ha sido enviado y esta pendiente de aprobacion por un administrador.</p>
        <button class="btn btn-primary btn-lg" @click="resetForm">
          Registrar otro
        </button>
      </div>

      <!-- Form -->
      <form v-else @submit.prevent="handleSubmit" class="public-form">
        <div v-if="error" class="alert alert-error">
          {{ error }}
        </div>

        <div class="form-group">
          <label class="form-label">
            <UserPlus :size="14" />
            Nombre completo
          </label>
          <input
            v-model="form.full_name"
            type="text"
            class="form-input"
            placeholder="Tu nombre completo"
          />
        </div>

        <div class="form-group">
          <label class="form-label">Sexo</label>
          <select v-model="form.sex" class="form-select">
            <option value="masculino">Masculino</option>
            <option value="femenino">Femenino</option>
            <option value="otro">Otro</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Tipo</label>
          <div class="radio-group">
            <label class="radio-option" :class="{ active: form.type === 'coach' }">
              <input type="radio" v-model="form.type" value="coach" />
              <span>Coach</span>
            </label>
            <label class="radio-option" :class="{ active: form.type === 'atleta_profesional' }">
              <input type="radio" v-model="form.type" value="atleta_profesional" />
              <span>Atleta Profesional</span>
            </label>
          </div>
        </div>

        <div class="info-box">
          <p>Tu registro sera revisado y aprobado por un administrador antes de que puedas registrar actividades.</p>
        </div>

        <button
          type="submit"
          class="btn btn-primary btn-lg submit-btn"
          :disabled="loading"
        >
          <Loader2 v-if="loading" :size="18" class="spin" />
          {{ loading ? 'Registrando...' : 'Enviar Registro' }}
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
  max-width: 460px;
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

.radio-group {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
}

.radio-option {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.75rem;
  border-radius: var(--radius-md);
  background: var(--gray-50);
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: all var(--transition-fast);
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.radio-option input {
  display: none;
}

.radio-option:hover {
  border-color: var(--primary);
}

.radio-option.active {
  border-color: var(--primary);
  background: var(--primary-subtle);
  color: var(--primary-dark);
  font-weight: 600;
}

.info-box {
  background: var(--primary-subtle);
  border: 1px solid rgba(34, 197, 94, 0.15);
  border-radius: var(--radius-md);
  padding: var(--space-md);
}

.info-box p {
  font-size: 0.8125rem;
  color: var(--text-secondary);
  line-height: 1.5;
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
}
</style>
