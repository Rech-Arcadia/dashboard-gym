<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useAdminsStore } from '@/stores/admins'
import { translateAuthError, isValidEmail, normalizeEmail } from '@/lib/auth-errors'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Loader2,
  ShieldCheck,
  Shield,
  UserPlus,
  Eye,
  EyeOff,
  Copy,
  Check
} from 'lucide-vue-next'

const auth = useAuthStore()
const store = useAdminsStore()

const showModal = ref(false)
const editingAdmin = ref(null)
const searchQuery = ref('')
const saving = ref(false)
const error = ref('')
const showPassword = ref(false)
const copied = ref('')
const createdCredentials = ref(null)

const form = ref({
  full_name: '',
  email: '',
  password: '',
  role: 'admin'
})

const filteredAdmins = computed(() => {
  const q = searchQuery.value.toLowerCase()
  if (!q) return store.admins
  return store.admins.filter(a =>
    a.full_name.toLowerCase().includes(q) ||
    a.email.toLowerCase().includes(q)
  )
})

function openCreate() {
  editingAdmin.value = null
  form.value = { full_name: '', email: '', password: '', role: 'admin' }
  error.value = ''
  showPassword.value = false
  createdCredentials.value = null
  showModal.value = true
}

function openEdit(admin) {
  editingAdmin.value = admin
  form.value = {
    full_name: admin.full_name,
    email: admin.email,
    password: '',
    role: admin.role
  }
  error.value = ''
  createdCredentials.value = null
  showModal.value = true
}

async function handleSave() {
  if (!form.value.full_name.trim()) {
    error.value = 'El nombre es requerido'
    return
  }

  if (editingAdmin.value) {
    // Update mode
    saving.value = true
    error.value = ''
    try {
      await store.updateAdmin(editingAdmin.value.id, {
        full_name: form.value.full_name,
        role: form.value.role
      })
      showModal.value = false
    } catch (err) {
      error.value = translateAuthError(err)
    } finally {
      saving.value = false
    }
  } else {
    // Create mode
    const cleanEmail = normalizeEmail(form.value.email)
    if (!cleanEmail) {
      error.value = 'El correo es requerido'
      return
    }
    if (!isValidEmail(cleanEmail)) {
      error.value = 'Formato de correo inválido. Ejemplo: nombre@dominio.com'
      return
    }
    if (!form.value.password || form.value.password.length < 6) {
      error.value = 'La contraseña debe tener al menos 6 caracteres'
      return
    }

    saving.value = true
    error.value = ''
    try {
      await store.createAdmin(cleanEmail, form.value.password, form.value.full_name)
      createdCredentials.value = {
        name: form.value.full_name,
        email: cleanEmail,
        password: form.value.password
      }
    } catch (err) {
      error.value = translateAuthError(err)
    } finally {
      saving.value = false
    }
  }
}

async function handleDelete(admin) {
  if (admin.id === auth.user.id) {
    alert('No puedes eliminar tu propia cuenta')
    return
  }
  if (!confirm(`Eliminar al administrador ${admin.full_name}? Ya no podra acceder al sistema.`)) return
  try {
    await store.deleteAdmin(admin.id)
  } catch (err) {
    alert('Error al eliminar: ' + translateAuthError(err))
  }
}

function getRoleBadge(role) {
  if (role === 'super_admin') return { class: 'badge-success', label: 'Super Admin', icon: ShieldCheck }
  return { class: 'badge-info', label: 'Administrador', icon: Shield }
}

async function copyToClipboard(text, field) {
  try {
    await navigator.clipboard.writeText(text)
    copied.value = field
    setTimeout(() => { copied.value = '' }, 2000)
  } catch {
    // Fallback
    const input = document.createElement('input')
    input.value = text
    document.body.appendChild(input)
    input.select()
    document.execCommand('copy')
    document.body.removeChild(input)
    copied.value = field
    setTimeout(() => { copied.value = '' }, 2000)
  }
}

function closeModal() {
  showModal.value = false
  createdCredentials.value = null
}

onMounted(() => store.fetchAdmins())
</script>

<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">Administradores</h2>
      <div class="header-actions">
        <div class="search-box">
          <Search :size="16" class="search-icon" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Buscar admin..."
            class="form-input search-input"
          />
        </div>
        <button class="btn btn-primary" @click="openCreate">
          <UserPlus :size="18" />
          Nuevo Admin
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="store.loading" class="loading-state">
      <Loader2 :size="32" class="spin" />
      <p>Cargando administradores...</p>
    </div>

    <!-- Empty -->
    <div v-else-if="store.admins.length === 0" class="empty-state">
      <Shield :size="48" class="empty-icon" />
      <h3>Sin administradores</h3>
      <p>Registra administradores para tu equipo</p>
      <button class="btn btn-primary" @click="openCreate">
        <UserPlus :size="18" />
        Agregar Admin
      </button>
    </div>

    <!-- Table / Cards -->
    <div v-else>
      <!-- Desktop table -->
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Rol</th>
              <th>Registro</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="admin in filteredAdmins" :key="admin.id">
              <td class="name-cell">
                {{ admin.full_name }}
                <span v-if="admin.id === auth.user.id" class="you-tag">(Tu)</span>
              </td>
              <td>{{ admin.email }}</td>
              <td>
                <span class="badge" :class="getRoleBadge(admin.role).class">
                  <component :is="getRoleBadge(admin.role).icon" :size="12" />
                  {{ getRoleBadge(admin.role).label }}
                </span>
              </td>
              <td class="date-cell">
                {{ new Date(admin.created_at).toLocaleDateString('es-ES') }}
              </td>
              <td>
                <div class="table-actions">
                  <button
                    class="btn btn-sm btn-secondary"
                    @click="openEdit(admin)"
                    title="Editar"
                  >
                    <Pencil :size="14" />
                  </button>
                  <button
                    v-if="admin.id !== auth.user.id"
                    class="btn btn-sm btn-danger"
                    @click="handleDelete(admin)"
                    title="Eliminar"
                  >
                    <Trash2 :size="14" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Mobile cards -->
      <div class="mobile-cards">
        <div v-for="admin in filteredAdmins" :key="admin.id" class="admin-card card">
          <div class="admin-card-header">
            <div>
              <h4>
                {{ admin.full_name }}
                <span v-if="admin.id === auth.user.id" class="you-tag">(Tu)</span>
              </h4>
              <p class="admin-email">{{ admin.email }}</p>
            </div>
            <span class="badge" :class="getRoleBadge(admin.role).class">
              {{ getRoleBadge(admin.role).label }}
            </span>
          </div>
          <div class="admin-card-actions">
            <button class="btn btn-sm btn-secondary" @click="openEdit(admin)">
              <Pencil :size="14" /> Editar
            </button>
            <button
              v-if="admin.id !== auth.user.id"
              class="btn btn-sm btn-danger"
              @click="handleDelete(admin)"
            >
              <Trash2 :size="14" /> Eliminar
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal -->
    <Teleport to="body">
      <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
        <div class="modal">
          <!-- Created credentials view -->
          <div v-if="createdCredentials" class="credentials-view">
            <div class="modal-header">
              <h3>Admin Creado</h3>
              <button class="modal-close" @click="closeModal">
                <X :size="20" />
              </button>
            </div>

            <div class="alert alert-success" style="margin-bottom: 1rem;">
              Administrador creado exitosamente. Comparte estas credenciales.
            </div>

            <div class="credential-card">
              <div class="credential-row">
                <span class="credential-label">Nombre</span>
                <span class="credential-value">{{ createdCredentials.name }}</span>
              </div>

              <div class="credential-row">
                <span class="credential-label">Correo</span>
                <div class="credential-copy">
                  <span class="credential-value">{{ createdCredentials.email }}</span>
                  <button class="copy-btn" @click="copyToClipboard(createdCredentials.email, 'email')">
                    <Check v-if="copied === 'email'" :size="14" class="copied" />
                    <Copy v-else :size="14" />
                  </button>
                </div>
              </div>

              <div class="credential-row">
                <span class="credential-label">Contrasena</span>
                <div class="credential-copy">
                  <span class="credential-value">{{ createdCredentials.password }}</span>
                  <button class="copy-btn" @click="copyToClipboard(createdCredentials.password, 'password')">
                    <Check v-if="copied === 'password'" :size="14" class="copied" />
                    <Copy v-else :size="14" />
                  </button>
                </div>
              </div>
            </div>

            <div class="modal-actions">
              <button class="btn btn-primary" @click="closeModal">
                Listo
              </button>
            </div>
          </div>

          <!-- Create/Edit form -->
          <div v-else>
            <div class="modal-header">
              <h3>{{ editingAdmin ? 'Editar Admin' : 'Nuevo Administrador' }}</h3>
              <button class="modal-close" @click="closeModal">
                <X :size="20" />
              </button>
            </div>

            <div v-if="error" class="alert alert-error" style="margin-bottom: 1rem;">
              {{ error }}
            </div>

            <form @submit.prevent="handleSave" class="modal-form">
              <div class="form-group">
                <label class="form-label">Nombre completo</label>
                <input
                  v-model="form.full_name"
                  type="text"
                  class="form-input"
                  placeholder="Nombre del administrador"
                />
              </div>

              <!-- Only show email/password on create -->
              <template v-if="!editingAdmin">
                <div class="form-group">
                  <label class="form-label">Correo electronico</label>
                  <input
                    v-model="form.email"
                    type="email"
                    class="form-input"
                    placeholder="nombre@dominio.com"
                    autocomplete="off"
                  />
                </div>

                <div class="form-group">
                  <label class="form-label">Contrasena</label>
                  <div class="password-input">
                    <input
                      v-model="form.password"
                      :type="showPassword ? 'text' : 'password'"
                      class="form-input"
                      placeholder="Minimo 6 caracteres"
                    />
                    <button type="button" class="password-toggle" @click="showPassword = !showPassword">
                      <EyeOff v-if="showPassword" :size="16" />
                      <Eye v-else :size="16" />
                    </button>
                  </div>
                </div>
              </template>

              <!-- Role selector (can't change own role) -->
              <div v-if="!editingAdmin || editingAdmin.id !== auth.user.id" class="form-group">
                <label class="form-label">Rol</label>
                <select v-model="form.role" class="form-select">
                  <option value="admin">Administrador</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>

              <div class="modal-actions">
                <button type="button" class="btn btn-secondary" @click="closeModal">
                  Cancelar
                </button>
                <button type="submit" class="btn btn-primary" :disabled="saving">
                  <Loader2 v-if="saving" :size="16" class="spin" />
                  {{ saving ? 'Guardando...' : (editingAdmin ? 'Actualizar' : 'Crear Admin') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.header-actions {
  display: flex;
  gap: var(--space-md);
  align-items: center;
}

.search-box {
  position: relative;
}

.search-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--gray-400);
  pointer-events: none;
}

.search-input {
  padding-left: 2.25rem;
  width: 220px;
}

/* Table */
.table-wrapper {
  overflow-x: auto;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  background: var(--surface-card);
}

.data-table th {
  text-align: left;
  padding: var(--space-md);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  border-bottom: 1px solid var(--border-color);
  background: var(--surface-elevated);
}

.data-table td {
  padding: var(--space-md);
  font-size: 0.875rem;
  color: var(--text-secondary);
  border-bottom: 1px solid var(--border-light);
}

.data-table tr:hover {
  background: var(--primary-subtle);
}

.name-cell {
  font-weight: 600;
  color: var(--text-primary) !important;
}

.you-tag {
  font-size: 0.75rem;
  font-weight: 400;
  color: var(--primary);
}

.date-cell {
  font-size: 0.8125rem !important;
  color: var(--text-muted) !important;
}

.table-actions {
  display: flex;
  gap: var(--space-xs);
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

/* Mobile cards */
.mobile-cards {
  display: none;
  flex-direction: column;
  gap: var(--space-md);
}

.admin-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: var(--space-md);
}

.admin-card-header h4 {
  font-weight: 600;
  color: var(--text-primary);
}

.admin-email {
  font-size: 0.8125rem;
  color: var(--text-muted);
  margin-top: 2px;
}

.admin-card-actions {
  display: flex;
  gap: var(--space-sm);
}

/* Loading & Empty */
.loading-state {
  text-align: center;
  padding: var(--space-2xl);
  color: var(--text-muted);
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty-state {
  text-align: center;
  padding: var(--space-2xl);
  color: var(--text-muted);
}

.empty-icon {
  color: var(--gray-300);
  margin: 0 auto var(--space-md);
}

.empty-state h3 {
  color: var(--text-secondary);
  margin-bottom: var(--space-xs);
}

.empty-state p {
  margin-bottom: var(--space-lg);
}

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: var(--space-md);
}

.modal {
  background: var(--surface-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-xl);
  padding: var(--space-xl);
  width: 100%;
  max-width: 480px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: var(--shadow-lg);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-lg);
}

.modal-header h3 {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--text-primary);
}

.modal-close {
  color: var(--text-muted);
  padding: var(--space-xs);
}

.modal-close:hover {
  color: var(--text-primary);
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
  margin-top: var(--space-sm);
}

/* Password input */
.password-input {
  position: relative;
}

.password-input .form-input {
  padding-right: 2.5rem;
}

.password-toggle {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  padding: 2px;
}

.password-toggle:hover {
  color: var(--text-primary);
}

/* Credentials view */
.credentials-view {
  display: flex;
  flex-direction: column;
}

.credential-card {
  background: var(--surface-elevated);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  overflow: hidden;
  margin-bottom: var(--space-lg);
}

.credential-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-md);
  border-bottom: 1px solid var(--border-color);
}

.credential-row:last-child {
  border-bottom: none;
}

.credential-label {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--text-muted);
  min-width: 80px;
}

.credential-copy {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.credential-value {
  font-size: 0.875rem;
  color: var(--text-primary);
  font-weight: 500;
  word-break: break-all;
}

.copy-btn {
  color: var(--text-muted);
  padding: 4px;
  border-radius: var(--radius-sm);
  flex-shrink: 0;
}

.copy-btn:hover {
  color: var(--primary);
  background: var(--primary-subtle);
}

.copied {
  color: var(--primary);
}

@media (max-width: 768px) {
  .header-actions {
    flex-direction: column;
    width: 100%;
  }

  .search-input {
    width: 100%;
  }

  .table-wrapper {
    display: none;
  }

  .mobile-cards {
    display: flex;
  }
}
</style>
