<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { translateAuthError, normalizeEmail } from '@/lib/auth-errors'
import { Dumbbell, Mail, Lock, Loader2 } from 'lucide-vue-next'
import ThemeToggle from '@/components/ThemeToggle.vue'

const router = useRouter()
const auth = useAuthStore()

const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function handleLogin() {
  if (!email.value || !password.value) {
    error.value = 'Completa todos los campos'
    return
  }

  loading.value = true
  error.value = ''

  try {
    await auth.login(normalizeEmail(email.value), password.value)
    router.push({ name: 'dashboard' })
  } catch (err) {
    error.value = translateAuthError(err)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <div class="theme-corner">
      <ThemeToggle />
    </div>
    <div class="login-card">
      <!-- Logo -->
      <div class="login-header">
        <div class="login-icon">
          <Dumbbell :size="36" />
        </div>
        <h1 class="login-title">GYM<span>Panel</span></h1>
        <p class="login-subtitle">Acceso Administradores</p>
      </div>

      <!-- Error -->
      <div v-if="error" class="alert alert-error">
        {{ error }}
      </div>

      <!-- Form -->
      <form @submit.prevent="handleLogin" class="login-form">
        <div class="form-group">
          <label class="form-label">Correo electronico</label>
          <div class="input-icon">
            <Mail :size="18" class="icon" />
            <input
              v-model="email"
              type="email"
              class="form-input"
              placeholder="admin@gym.com"
              autocomplete="email"
            />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Contrasena</label>
          <div class="input-icon">
            <Lock :size="18" class="icon" />
            <input
              v-model="password"
              type="password"
              class="form-input"
              placeholder="••••••••"
              autocomplete="current-password"
            />
          </div>
        </div>

        <button
          type="submit"
          class="btn btn-primary btn-lg login-btn"
          :disabled="loading"
        >
          <Loader2 v-if="loading" :size="18" class="spin" />
          {{ loading ? 'Ingresando...' : 'Ingresar' }}
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-md);
  background: var(--gray-50);
}

.login-card {
  width: 100%;
  max-width: 420px;
  background: var(--white);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-xl);
  padding: var(--space-2xl);
  box-shadow: var(--shadow-lg);
}

.login-header {
  text-align: center;
  margin-bottom: var(--space-xl);
}

.login-icon {
  width: 64px;
  height: 64px;
  background: var(--primary);
  border-radius: var(--radius-xl);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--white);
  margin: 0 auto var(--space-md);
  box-shadow: var(--shadow-glow);
}

.login-title {
  font-size: 1.75rem;
  font-weight: 800;
  color: var(--text-primary);
}

.login-title span {
  color: var(--primary);
}

.login-subtitle {
  color: var(--text-muted);
  font-size: 0.9rem;
  margin-top: var(--space-xs);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.input-icon {
  position: relative;
}

.input-icon .icon {
  position: absolute;
  left: 0.875rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--gray-400);
  pointer-events: none;
}

.input-icon .form-input {
  padding-left: 2.75rem;
}

.login-btn {
  width: 100%;
  margin-top: var(--space-sm);
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.alert {
  margin-bottom: var(--space-md);
}

.theme-corner {
  position: fixed;
  top: var(--space-md);
  right: var(--space-md);
  z-index: 10;
}
</style>
