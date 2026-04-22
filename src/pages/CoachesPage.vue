<script setup>
import { ref, onMounted, computed } from 'vue'
import { useCoachesStore } from '@/stores/coaches'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Loader2,
  Users
} from 'lucide-vue-next'

const store = useCoachesStore()

const showModal = ref(false)
const editingCoach = ref(null)
const searchQuery = ref('')
const saving = ref(false)
const error = ref('')

const form = ref({
  full_name: '',
  sex: 'masculino',
  type: 'coach',
  status: 'approved'
})

const filteredCoaches = computed(() => {
  const q = searchQuery.value.toLowerCase()
  if (!q) return store.coaches
  return store.coaches.filter(c =>
    c.full_name.toLowerCase().includes(q) ||
    c.type.toLowerCase().includes(q)
  )
})

function openCreate() {
  editingCoach.value = null
  form.value = { full_name: '', sex: 'masculino', type: 'coach', status: 'approved' }
  error.value = ''
  showModal.value = true
}

function openEdit(coach) {
  editingCoach.value = coach
  form.value = {
    full_name: coach.full_name,
    sex: coach.sex,
    type: coach.type,
    status: coach.status
  }
  error.value = ''
  showModal.value = true
}

async function handleSave() {
  if (!form.value.full_name.trim()) {
    error.value = 'El nombre es requerido'
    return
  }

  saving.value = true
  error.value = ''

  try {
    if (editingCoach.value) {
      await store.updateCoach(editingCoach.value.id, form.value)
    } else {
      await store.createCoach(form.value)
    }
    showModal.value = false
  } catch (err) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}

async function handleDelete(coach) {
  if (!confirm(`Eliminar a ${coach.full_name}?`)) return
  try {
    await store.deleteCoach(coach.id)
  } catch (err) {
    alert('Error al eliminar: ' + err.message)
  }
}

function getStatusBadge(status) {
  const map = {
    approved: { class: 'badge-success', label: 'Aprobado' },
    pending: { class: 'badge-warning', label: 'Pendiente' },
    rejected: { class: 'badge-danger', label: 'Rechazado' }
  }
  return map[status] || map.pending
}

function getTypeLabel(type) {
  return type === 'coach' ? 'Coach' : 'Atleta Profesional'
}

function getSexLabel(sex) {
  const map = { masculino: 'Masculino', femenino: 'Femenino', otro: 'Otro' }
  return map[sex] || sex
}

onMounted(() => store.fetchCoaches())
</script>

<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">Coaches</h2>
      <div class="header-actions">
        <div class="search-box">
          <Search :size="16" class="search-icon" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Buscar coach..."
            class="form-input search-input"
          />
        </div>
        <button class="btn btn-primary" @click="openCreate">
          <Plus :size="18" />
          Nuevo Coach
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="store.loading" class="loading-state">
      <Loader2 :size="32" class="spin" />
      <p>Cargando coaches...</p>
    </div>

    <!-- Empty state -->
    <div v-else-if="store.coaches.length === 0" class="empty-state">
      <Users :size="48" class="empty-icon" />
      <h3>Sin coaches registrados</h3>
      <p>Agrega tu primer coach para comenzar</p>
      <button class="btn btn-primary" @click="openCreate">
        <Plus :size="18" />
        Agregar Coach
      </button>
    </div>

    <!-- Coaches table/cards -->
    <div v-else>
      <!-- Desktop table -->
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Tipo</th>
              <th>Sexo</th>
              <th>Estado</th>
              <th>Registro</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="coach in filteredCoaches" :key="coach.id">
              <td class="name-cell">{{ coach.full_name }}</td>
              <td>
                <span class="badge badge-info">{{ getTypeLabel(coach.type) }}</span>
              </td>
              <td>{{ getSexLabel(coach.sex) }}</td>
              <td>
                <span class="badge" :class="getStatusBadge(coach.status).class">
                  {{ getStatusBadge(coach.status).label }}
                </span>
              </td>
              <td class="date-cell">
                {{ new Date(coach.created_at).toLocaleDateString('es-ES') }}
              </td>
              <td>
                <div class="table-actions">
                  <button class="btn btn-sm btn-secondary" @click="openEdit(coach)" title="Editar">
                    <Pencil :size="14" />
                  </button>
                  <button class="btn btn-sm btn-danger" @click="handleDelete(coach)" title="Eliminar">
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
        <div v-for="coach in filteredCoaches" :key="coach.id" class="coach-card card">
          <div class="coach-card-header">
            <h4>{{ coach.full_name }}</h4>
            <span class="badge" :class="getStatusBadge(coach.status).class">
              {{ getStatusBadge(coach.status).label }}
            </span>
          </div>
          <div class="coach-card-info">
            <span class="badge badge-info">{{ getTypeLabel(coach.type) }}</span>
            <span class="coach-sex">{{ getSexLabel(coach.sex) }}</span>
          </div>
          <div class="coach-card-actions">
            <button class="btn btn-sm btn-secondary" @click="openEdit(coach)">
              <Pencil :size="14" /> Editar
            </button>
            <button class="btn btn-sm btn-danger" @click="handleDelete(coach)">
              <Trash2 :size="14" /> Eliminar
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal -->
    <Teleport to="body">
      <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
        <div class="modal">
          <div class="modal-header">
            <h3>{{ editingCoach ? 'Editar Coach' : 'Nuevo Coach' }}</h3>
            <button class="modal-close" @click="showModal = false">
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
                placeholder="Nombre del coach"
              />
            </div>

            <div class="form-row">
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
                <select v-model="form.type" class="form-select">
                  <option value="coach">Coach</option>
                  <option value="atleta_profesional">Atleta Profesional</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Estado</label>
              <select v-model="form.status" class="form-select">
                <option value="approved">Aprobado</option>
                <option value="pending">Pendiente</option>
                <option value="rejected">Rechazado</option>
              </select>
            </div>

            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" @click="showModal = false">
                Cancelar
              </button>
              <button type="submit" class="btn btn-primary" :disabled="saving">
                <Loader2 v-if="saving" :size="16" class="spin" />
                {{ saving ? 'Guardando...' : (editingCoach ? 'Actualizar' : 'Registrar') }}
              </button>
            </div>
          </form>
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
  background: var(--white);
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
  background: var(--gray-50);
}

.data-table td {
  padding: var(--space-md);
  font-size: 0.875rem;
  color: var(--text-secondary);
  border-bottom: 1px solid var(--border-light);
}

.data-table tr:hover {
  background: var(--gray-50);
}

.name-cell {
  font-weight: 600;
  color: var(--text-primary) !important;
}

.date-cell {
  font-size: 0.8125rem !important;
  color: var(--text-muted) !important;
}

.table-actions {
  display: flex;
  gap: var(--space-xs);
}

/* Mobile cards */
.mobile-cards {
  display: none;
  flex-direction: column;
  gap: var(--space-md);
}

.coach-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-sm);
}

.coach-card-header h4 {
  font-weight: 600;
  color: var(--text-primary);
}

.coach-card-info {
  display: flex;
  gap: var(--space-sm);
  align-items: center;
  margin-bottom: var(--space-md);
}

.coach-sex {
  font-size: 0.8125rem;
  color: var(--text-muted);
}

.coach-card-actions {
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
  background: var(--white);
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
  color: var(--gray-400);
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

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-md);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
  margin-top: var(--space-sm);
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

  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>
