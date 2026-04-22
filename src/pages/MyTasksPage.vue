<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useTasksStore } from '@/stores/tasks'
import {
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  X,
  Loader2,
  ClipboardList,
  Calendar,
  Clock,
  FileText,
  AlertTriangle
} from 'lucide-vue-next'

const auth = useAuthStore()
const store = useTasksStore()
const route = useRoute()
const router = useRouter()

const showModal = ref(false)
const saving = ref(false)
const error = ref('')
const filter = ref('all')
const selected = ref(null)
const loadingDetail = ref(false)

function defaultTime() {
  const d = new Date()
  d.setMinutes(d.getMinutes() + (5 - (d.getMinutes() % 5)))
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const form = ref({
  title: '',
  description: '',
  task_date: new Date().toISOString().split('T')[0],
  task_time: defaultTime()
})

const filteredTasks = computed(() => {
  if (filter.value === 'pending') return store.tasks.filter(t => !t.is_completed)
  if (filter.value === 'completed') return store.tasks.filter(t => t.is_completed)
  return store.tasks
})

const stats = computed(() => ({
  total: store.tasks.length,
  pending: store.tasks.filter(t => !t.is_completed).length,
  completed: store.tasks.filter(t => t.is_completed).length
}))

function openCreate() {
  form.value = {
    title: '',
    description: '',
    task_date: new Date().toISOString().split('T')[0],
    task_time: defaultTime()
  }
  error.value = ''
  showModal.value = true
}

async function handleSave() {
  if (!form.value.title.trim()) {
    error.value = 'El titulo es requerido'
    return
  }

  saving.value = true
  error.value = ''

  try {
    await store.createTask({
      title: form.value.title,
      description: form.value.description,
      task_date: form.value.task_date,
      task_time: form.value.task_time || null,
      owner_id: auth.user.id
    })
    showModal.value = false
  } catch (err) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}

async function toggleComplete(task) {
  try {
    const updated = await store.updateTask(task.id, { is_completed: !task.is_completed })
    if (selected.value?.id === task.id) selected.value = updated
  } catch (err) {
    alert('Error: ' + err.message)
  }
}

async function handleDelete(task) {
  if (!confirm('Eliminar este pendiente?')) return
  try {
    await store.deleteTask(task.id)
    if (selected.value?.id === task.id) closeDetail()
  } catch (err) {
    alert('Error: ' + err.message)
  }
}

function openDetail(task) {
  selected.value = task
  if (route.query.id !== task.id) {
    router.replace({ query: { ...route.query, id: task.id } })
  }
}

function closeDetail() {
  selected.value = null
  const { id, ...rest } = route.query
  router.replace({ query: rest })
}

async function openFromQuery(id) {
  if (!id) return
  const local = store.tasks.find((t) => t.id === id)
  if (local) {
    selected.value = local
    return
  }
  loadingDetail.value = true
  try {
    const task = await store.fetchTaskById(id)
    if (task) {
      selected.value = task
    } else {
      const { id: _omit, ...rest } = route.query
      router.replace({ query: rest })
    }
  } catch (err) {
    console.error(err)
  } finally {
    loadingDetail.value = false
  }
}

function formatDate(date) {
  return new Date(date + 'T00:00:00').toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  })
}

function formatDateLong(date) {
  if (!date) return ''
  return new Date(date + 'T00:00:00').toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

function formatTime(time) {
  if (!time) return ''
  const [h, m] = time.split(':')
  const hour = parseInt(h, 10)
  const ampm = hour >= 12 ? 'PM' : 'AM'
  const h12 = hour % 12 || 12
  return `${h12}:${m} ${ampm}`
}

function isOverdue(task) {
  if (task.is_completed) return false
  const today = new Date()
  const todayStr = today.toISOString().split('T')[0]
  if (task.task_date < todayStr) return true
  if (task.task_date > todayStr) return false
  // Same day — compare by time if present
  if (!task.task_time) return false
  const [h, m] = task.task_time.split(':').map(Number)
  const taskMinutes = h * 60 + m
  const nowMinutes = today.getHours() * 60 + today.getMinutes()
  return taskMinutes < nowMinutes
}

watch(
  () => route.query.id,
  (id) => {
    if (id) openFromQuery(String(id))
    else selected.value = null
  }
)

onMounted(async () => {
  await store.fetchTasks()
  if (route.query.id) openFromQuery(String(route.query.id))
})
</script>

<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">Mis Pendientes</h2>
      <button class="btn btn-primary" @click="openCreate">
        <Plus :size="18" />
        Nuevo Pendiente
      </button>
    </div>

    <!-- Stats -->
    <div class="stats-row">
      <div class="stat-card card" @click="filter = 'all'">
        <span class="stat-value">{{ stats.total }}</span>
        <span class="stat-label">Total</span>
      </div>
      <div class="stat-card card" @click="filter = 'pending'">
        <span class="stat-value text-warning">{{ stats.pending }}</span>
        <span class="stat-label">Pendientes</span>
      </div>
      <div class="stat-card card" @click="filter = 'completed'">
        <span class="stat-value text-success">{{ stats.completed }}</span>
        <span class="stat-label">Completados</span>
      </div>
    </div>

    <!-- Filters -->
    <div class="filter-row">
      <button
        class="filter-btn"
        :class="{ active: filter === 'all' }"
        @click="filter = 'all'"
      >Todos</button>
      <button
        class="filter-btn"
        :class="{ active: filter === 'pending' }"
        @click="filter = 'pending'"
      >Pendientes</button>
      <button
        class="filter-btn"
        :class="{ active: filter === 'completed' }"
        @click="filter = 'completed'"
      >Completados</button>
    </div>

    <!-- Loading -->
    <div v-if="store.loading" class="loading-state">
      <Loader2 :size="32" class="spin" />
    </div>

    <!-- Empty -->
    <div v-else-if="filteredTasks.length === 0" class="empty-state">
      <ClipboardList :size="48" class="empty-icon" />
      <h3>{{ filter === 'all' ? 'Sin pendientes' : 'Sin resultados' }}</h3>
      <p>{{ filter === 'all' ? 'Agrega tus pendientes y tareas' : 'No hay tareas con este filtro' }}</p>
    </div>

    <!-- Tasks list -->
    <div v-else class="tasks-list">
      <div
        v-for="task in filteredTasks"
        :key="task.id"
        class="task-item card"
        :class="{ completed: task.is_completed, overdue: isOverdue(task) }"
        @click="openDetail(task)"
      >
        <button class="task-check" @click.stop="toggleComplete(task)">
          <CheckCircle2 v-if="task.is_completed" :size="22" class="check-done" />
          <Circle v-else :size="22" class="check-pending" />
        </button>

        <div class="task-content">
          <h4 :class="{ 'line-through': task.is_completed }">{{ task.title }}</h4>
          <p v-if="task.description" class="task-desc">{{ task.description }}</p>
          <div class="task-meta">
            <span class="task-date" :class="{ 'text-danger': isOverdue(task) }">
              <Calendar :size="12" />
              {{ formatDate(task.task_date) }}
            </span>
            <span v-if="task.task_time" class="task-time" :class="{ 'text-danger': isOverdue(task) }">
              <Clock :size="12" />
              {{ formatTime(task.task_time) }}
            </span>
            <span v-if="isOverdue(task)" class="badge badge-danger">Vencido</span>
          </div>
        </div>

        <button class="task-delete" @click.stop="handleDelete(task)" title="Eliminar">
          <Trash2 :size="16" />
        </button>
      </div>
    </div>

    <!-- Detail modal -->
    <Teleport to="body">
      <div v-if="selected || loadingDetail" class="modal-overlay" @click.self="closeDetail">
        <div class="modal">
          <div class="modal-header">
            <h3>Detalle del pendiente</h3>
            <button class="modal-close" @click="closeDetail">
              <X :size="20" />
            </button>
          </div>

          <div v-if="loadingDetail" class="detail-loading">
            <Loader2 :size="28" class="spin" />
            <p>Cargando...</p>
          </div>

          <div v-else-if="selected" class="detail-body">
            <!-- Title + status -->
            <div class="detail-title-row">
              <button class="task-check big" @click="toggleComplete(selected)">
                <CheckCircle2 v-if="selected.is_completed" :size="28" class="check-done" />
                <Circle v-else :size="28" class="check-pending" />
              </button>
              <div class="detail-title-wrap">
                <h4 :class="{ 'line-through': selected.is_completed }">{{ selected.title }}</h4>
                <div class="detail-badges">
                  <span
                    class="badge"
                    :class="selected.is_completed ? 'badge-success' : 'badge-warning'"
                  >
                    {{ selected.is_completed ? 'Completado' : 'Pendiente' }}
                  </span>
                  <span v-if="isOverdue(selected)" class="badge badge-danger">
                    <AlertTriangle :size="12" /> Vencido
                  </span>
                </div>
              </div>
            </div>

            <!-- Description -->
            <div v-if="selected.description" class="detail-row">
              <div class="detail-icon"><FileText :size="18" /></div>
              <div>
                <span class="detail-label">Descripción</span>
                <p class="detail-text">{{ selected.description }}</p>
              </div>
            </div>

            <!-- Date -->
            <div class="detail-row">
              <div class="detail-icon"><Calendar :size="18" /></div>
              <div>
                <span class="detail-label">Fecha</span>
                <span class="detail-value">{{ formatDateLong(selected.task_date) }}</span>
              </div>
            </div>

            <!-- Time -->
            <div v-if="selected.task_time" class="detail-row">
              <div class="detail-icon"><Clock :size="18" /></div>
              <div>
                <span class="detail-label">Hora</span>
                <span class="detail-value">{{ formatTime(selected.task_time) }}</span>
              </div>
            </div>

            <!-- Created -->
            <div class="detail-row">
              <div class="detail-icon"><ClipboardList :size="18" /></div>
              <div>
                <span class="detail-label">Creado el</span>
                <span class="detail-value">
                  {{ new Date(selected.created_at).toLocaleString('es-ES') }}
                </span>
              </div>
            </div>

            <div class="modal-actions">
              <button class="btn btn-danger" @click="handleDelete(selected)">
                <Trash2 :size="16" />
                Eliminar
              </button>
              <button
                class="btn btn-primary"
                @click="toggleComplete(selected)"
              >
                <CheckCircle2 :size="16" />
                {{ selected.is_completed ? 'Marcar como pendiente' : 'Marcar completado' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Create modal -->
    <Teleport to="body">
      <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
        <div class="modal">
          <div class="modal-header">
            <h3>Nuevo Pendiente</h3>
            <button class="modal-close" @click="showModal = false">
              <X :size="20" />
            </button>
          </div>

          <div v-if="error" class="alert alert-error" style="margin-bottom: 1rem;">
            {{ error }}
          </div>

          <form @submit.prevent="handleSave" class="modal-form">
            <div class="form-group">
              <label class="form-label">Titulo</label>
              <input
                v-model="form.title"
                type="text"
                class="form-input"
                placeholder="Que necesitas hacer?"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Descripcion (opcional)</label>
              <textarea
                v-model="form.description"
                class="form-textarea"
                placeholder="Detalles adicionales..."
              />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Fecha</label>
                <input
                  v-model="form.task_date"
                  type="date"
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label class="form-label">Hora</label>
                <input
                  v-model="form.task_time"
                  type="time"
                  class="form-input"
                />
              </div>
            </div>

            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" @click="showModal = false">
                Cancelar
              </button>
              <button type="submit" class="btn btn-primary" :disabled="saving">
                <Loader2 v-if="saving" :size="16" class="spin" />
                {{ saving ? 'Guardando...' : 'Crear Pendiente' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.stats-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-md);
  margin-bottom: var(--space-xl);
}

.stat-card {
  text-align: center;
  padding: var(--space-lg);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.stat-card:hover {
  border-color: var(--primary);
  box-shadow: var(--shadow-md);
}

.stat-value {
  display: block;
  font-size: 1.75rem;
  font-weight: 800;
  color: var(--text-primary);
}

.stat-label {
  font-size: 0.8125rem;
  color: var(--text-muted);
  margin-top: var(--space-xs);
}

.text-warning { color: var(--warning); }
.text-success { color: var(--primary); }
.text-danger { color: var(--danger); }

.filter-row {
  display: flex;
  gap: var(--space-sm);
  margin-bottom: var(--space-lg);
}

.filter-btn {
  padding: 0.5rem 1rem;
  border-radius: var(--radius-full);
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-secondary);
  background: var(--white);
  border: 1px solid var(--border-color);
  transition: all var(--transition-fast);
}

.filter-btn:hover {
  border-color: var(--primary);
  color: var(--primary-dark);
}

.filter-btn.active {
  background: var(--primary);
  color: var(--white);
  border-color: var(--primary);
}

.tasks-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.task-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-md);
  padding: var(--space-md) var(--space-lg);
  transition: all var(--transition-fast);
  cursor: pointer;
}

.task-item:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--primary);
}

.task-item.completed {
  opacity: 0.6;
}

.task-item.overdue {
  border-left: 3px solid var(--danger);
}

.task-check {
  padding: 2px;
  flex-shrink: 0;
  margin-top: 2px;
}

.check-pending {
  color: var(--gray-300);
  transition: color var(--transition-fast);
}

.check-pending:hover {
  color: var(--primary);
}

.check-done {
  color: var(--primary);
}

.task-content {
  flex: 1;
  min-width: 0;
}

.task-content h4 {
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--text-primary);
}

.line-through {
  text-decoration: line-through;
  opacity: 0.7;
}

.task-desc {
  font-size: 0.8125rem;
  color: var(--text-muted);
  margin-top: 2px;
}

.task-meta {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin-top: var(--space-xs);
}

.task-date,
.task-time {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-md);
}

@media (max-width: 480px) {
  .form-row {
    grid-template-columns: 1fr;
  }
}

.task-delete {
  color: var(--gray-300);
  padding: var(--space-xs);
  flex-shrink: 0;
  opacity: 0;
  transition: all var(--transition-fast);
}

.task-item:hover .task-delete {
  opacity: 1;
}

.task-delete:hover {
  color: var(--danger);
}

/* Loading & Empty */
.loading-state {
  text-align: center;
  padding: var(--space-2xl);
  color: var(--text-muted);
}

.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.empty-state {
  text-align: center;
  padding: var(--space-2xl);
  color: var(--text-muted);
}

.empty-icon {
  color: var(--gray-300);
  margin: 0 auto var(--space-md);
}

.empty-state h3 { color: var(--text-secondary); margin-bottom: var(--space-xs); }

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
  box-shadow: var(--shadow-lg);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-lg);
}

.modal-header h3 { font-size: 1.125rem; font-weight: 700; color: var(--text-primary); }
.modal-close { color: var(--gray-400); padding: var(--space-xs); }
.modal-close:hover { color: var(--text-primary); }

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

/* Detail modal */
.detail-loading {
  text-align: center;
  padding: var(--space-xl) 0;
  color: var(--text-muted);
}

.detail-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.detail-title-row {
  display: flex;
  align-items: flex-start;
  gap: var(--space-md);
  padding-bottom: var(--space-md);
  border-bottom: 1px solid var(--border-color);
}

.task-check.big {
  padding: 0;
  margin-top: 2px;
}

.detail-title-wrap {
  flex: 1;
  min-width: 0;
}

.detail-title-wrap h4 {
  font-size: 1.0625rem;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.35;
  word-break: break-word;
}

.detail-badges {
  display: flex;
  gap: var(--space-xs);
  margin-top: var(--space-xs);
  flex-wrap: wrap;
}

.detail-row {
  display: flex;
  gap: var(--space-md);
  padding: var(--space-md);
  background: var(--surface-elevated, var(--gray-50));
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
}

.detail-icon {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: var(--radius-md);
  background: var(--primary-subtle);
  color: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.detail-row > div:last-child {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.detail-label {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}

.detail-value {
  font-size: 0.9375rem;
  color: var(--text-primary);
  font-weight: 500;
  text-transform: capitalize;
}

.detail-text {
  font-size: 0.9375rem;
  color: var(--text-primary);
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}

.detail-body .modal-actions {
  justify-content: space-between;
}

@media (max-width: 480px) {
  .detail-body .modal-actions {
    flex-direction: column-reverse;
  }
  .detail-body .modal-actions .btn {
    width: 100%;
  }
}

@media (max-width: 768px) {
  .stats-row {
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-sm);
  }

  .stat-value { font-size: 1.25rem; }

  .task-delete { opacity: 1; }

  .filter-row { overflow-x: auto; }
}
</style>
