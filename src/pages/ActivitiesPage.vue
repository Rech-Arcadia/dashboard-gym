<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useActivitiesStore } from '@/stores/activities'
import {
  Search,
  Trash2,
  X,
  Loader2,
  Dumbbell,
  Calendar,
  Clock,
  User,
  FileText,
  ChevronRight,
  SlidersHorizontal,
  Users,
  Medal
} from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const store = useActivitiesStore()

const searchQuery = ref('')
const filterType = ref('all')
const filterMonth = ref('')
const selected = ref(null)
const loadingDetail = ref(false)

const filteredActivities = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return store.activities.filter((a) => {
    if (filterType.value !== 'all' && a.coach?.type !== filterType.value) return false
    if (filterMonth.value && !a.activity_date.startsWith(filterMonth.value)) return false
    if (!q) return true
    return (
      a.coach?.full_name?.toLowerCase().includes(q) ||
      a.reason?.toLowerCase().includes(q)
    )
  })
})

const stats = computed(() => {
  const total = store.activities.length
  const coaches = store.activities.filter((a) => a.coach?.type === 'coach').length
  const athletes = store.activities.filter((a) => a.coach?.type === 'atleta_profesional').length
  return { total, coaches, athletes }
})

const hasActiveFilters = computed(
  () => filterType.value !== 'all' || !!filterMonth.value || !!searchQuery.value.trim()
)

const activeFilterCount = computed(
  () =>
    (filterType.value !== 'all' ? 1 : 0) +
    (filterMonth.value ? 1 : 0) +
    (searchQuery.value.trim() ? 1 : 0)
)

const monthLabel = computed(() => {
  if (!filterMonth.value) return ''
  const [y, m] = filterMonth.value.split('-')
  const d = new Date(Number(y), Number(m) - 1, 1)
  return d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
})

function clearAll() {
  filterType.value = 'all'
  filterMonth.value = ''
  searchQuery.value = ''
}

const typeOptions = [
  { value: 'all', label: 'Todos', icon: SlidersHorizontal },
  { value: 'coach', label: 'Coaches', icon: Users },
  { value: 'atleta_profesional', label: 'Atletas', icon: Medal }
]

const monthInput = ref(null)

function openMonthPicker() {
  const el = monthInput.value
  if (!el) return
  try {
    if (typeof el.showPicker === 'function') {
      el.showPicker()
    } else {
      el.focus()
      el.click()
    }
  } catch {
    el.focus()
  }
}

function formatDate(date) {
  if (!date) return ''
  return new Date(date + 'T00:00:00').toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

function formatDateShort(date) {
  if (!date) return ''
  return new Date(date + 'T00:00:00').toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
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

function typeLabel(type) {
  return type === 'coach' ? 'Coach' : type === 'atleta_profesional' ? 'Atleta Profesional' : '—'
}

async function openDetail(activity) {
  selected.value = activity
  // Keep the URL synced so the modal is shareable / reloadable.
  if (route.query.id !== activity.id) {
    router.replace({ query: { ...route.query, id: activity.id } })
  }
}

function closeDetail() {
  selected.value = null
  const { id, ...rest } = route.query
  router.replace({ query: rest })
}

async function handleDelete(activity) {
  if (!confirm(`Eliminar esta actividad de ${activity.coach?.full_name || 'coach'}?`)) return
  try {
    await store.deleteActivity(activity.id)
    if (selected.value?.id === activity.id) closeDetail()
  } catch (err) {
    alert('Error al eliminar: ' + err.message)
  }
}

async function openFromQuery(id) {
  if (!id) return
  const local = store.activities.find((a) => a.id === id)
  if (local) {
    selected.value = local
    return
  }
  loadingDetail.value = true
  try {
    const activity = await store.fetchActivityById(id)
    if (activity) {
      selected.value = activity
    } else {
      // Invalid id in URL — clean it up.
      const { id: _omit, ...rest } = route.query
      router.replace({ query: rest })
    }
  } catch (err) {
    console.error(err)
  } finally {
    loadingDetail.value = false
  }
}

watch(
  () => route.query.id,
  (id) => {
    if (id) openFromQuery(String(id))
    else selected.value = null
  }
)

onMounted(async () => {
  if (store.activities.length === 0) await store.fetchActivities()
  if (route.query.id) openFromQuery(String(route.query.id))
})
</script>

<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">Registro de Actividades</h2>
    </div>

    <!-- Stats -->
    <div class="stats-row">
      <div class="stat-card card">
        <span class="stat-value">{{ stats.total }}</span>
        <span class="stat-label">Total</span>
      </div>
      <div class="stat-card card">
        <span class="stat-value text-info">{{ stats.coaches }}</span>
        <span class="stat-label">De coaches</span>
      </div>
      <div class="stat-card card">
        <span class="stat-value text-primary">{{ stats.athletes }}</span>
        <span class="stat-label">De atletas</span>
      </div>
    </div>

    <!-- Filters -->
    <div class="filters">
      <!-- Search: primary filter, full width -->
      <div class="search-box">
        <Search :size="18" class="search-icon" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Buscar por coach o motivo..."
          class="search-input"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="search-clear"
          aria-label="Limpiar búsqueda"
          @click="searchQuery = ''"
        >
          <X :size="14" />
        </button>
      </div>

      <!-- Secondary filters -->
      <div class="filters-secondary">
        <!-- Type: segmented control -->
        <div class="segmented" role="tablist" aria-label="Filtrar por tipo">
          <button
            v-for="opt in typeOptions"
            :key="opt.value"
            type="button"
            role="tab"
            :aria-selected="filterType === opt.value"
            class="segment"
            :class="{ active: filterType === opt.value }"
            @click="filterType = opt.value"
          >
            <component :is="opt.icon" :size="14" />
            <span>{{ opt.label }}</span>
          </button>
        </div>

        <!-- Month picker with icon -->
        <button
          type="button"
          class="month-picker"
          :class="{ active: !!filterMonth }"
          @click="openMonthPicker"
        >
          <Calendar :size="16" class="month-icon" />
          <span class="month-label">{{ monthLabel || 'Mes' }}</span>
          <button
            v-if="filterMonth"
            type="button"
            class="month-clear"
            aria-label="Quitar filtro de mes"
            @click.stop="filterMonth = ''"
          >
            <X :size="12" />
          </button>
          <input
            ref="monthInput"
            v-model="filterMonth"
            type="month"
            class="month-input"
            aria-label="Filtrar por mes"
            tabindex="-1"
          />
        </button>

        <!-- Results counter -->
        <span class="results-count">
          <strong>{{ filteredActivities.length }}</strong>
          de {{ store.activities.length }}
        </span>

        <!-- Clear all -->
        <button
          v-if="hasActiveFilters"
          type="button"
          class="clear-all"
          @click="clearAll"
        >
          <X :size="14" />
          Limpiar filtros ({{ activeFilterCount }})
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="store.loading" class="loading-state">
      <Loader2 :size="32" class="spin" />
      <p>Cargando actividades...</p>
    </div>

    <!-- Empty -->
    <div v-else-if="filteredActivities.length === 0" class="empty-state">
      <Dumbbell :size="48" class="empty-icon" />
      <h3>{{ store.activities.length === 0 ? 'Sin actividades' : 'Sin resultados' }}</h3>
      <p>
        {{ store.activities.length === 0
          ? 'Las actividades registradas por los coaches aparecerán aquí'
          : 'Prueba a cambiar los filtros' }}
      </p>
    </div>

    <!-- Table / cards -->
    <div v-else>
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Hora</th>
              <th>Coach</th>
              <th>Tipo</th>
              <th>Motivo</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="activity in filteredActivities"
              :key="activity.id"
              class="row-clickable"
              @click="openDetail(activity)"
            >
              <td>{{ formatDateShort(activity.activity_date) }}</td>
              <td>{{ formatTime(activity.start_time) }}</td>
              <td class="name-cell">{{ activity.coach?.full_name || '—' }}</td>
              <td>
                <span class="badge badge-info">{{ typeLabel(activity.coach?.type) }}</span>
              </td>
              <td class="reason-cell">{{ activity.reason }}</td>
              <td class="actions-cell">
                <ChevronRight :size="16" class="chevron" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Mobile cards -->
      <div class="mobile-cards">
        <div
          v-for="activity in filteredActivities"
          :key="activity.id"
          class="activity-card card"
          @click="openDetail(activity)"
        >
          <div class="activity-card-header">
            <div>
              <h4>{{ activity.coach?.full_name || 'Coach' }}</h4>
              <p class="activity-meta">
                {{ formatDateShort(activity.activity_date) }} · {{ formatTime(activity.start_time) }}
              </p>
            </div>
            <span class="badge badge-info">{{ typeLabel(activity.coach?.type) }}</span>
          </div>
          <p class="activity-reason">{{ activity.reason }}</p>
        </div>
      </div>
    </div>

    <!-- Detail modal -->
    <Teleport to="body">
      <div v-if="selected || loadingDetail" class="modal-overlay" @click.self="closeDetail">
        <div class="modal">
          <div class="modal-header">
            <h3>Detalle de actividad</h3>
            <button class="modal-close" @click="closeDetail">
              <X :size="20" />
            </button>
          </div>

          <div v-if="loadingDetail" class="modal-loading">
            <Loader2 :size="28" class="spin" />
            <p>Cargando...</p>
          </div>

          <div v-else-if="selected" class="detail-body">
            <div class="detail-row">
              <div class="detail-icon"><User :size="18" /></div>
              <div>
                <span class="detail-label">Coach</span>
                <span class="detail-value">{{ selected.coach?.full_name || '—' }}</span>
                <span class="badge badge-info" style="margin-top: 4px;">
                  {{ typeLabel(selected.coach?.type) }}
                </span>
              </div>
            </div>

            <div class="detail-row">
              <div class="detail-icon"><Calendar :size="18" /></div>
              <div>
                <span class="detail-label">Fecha</span>
                <span class="detail-value">{{ formatDate(selected.activity_date) }}</span>
              </div>
            </div>

            <div class="detail-row">
              <div class="detail-icon"><Clock :size="18" /></div>
              <div>
                <span class="detail-label">Hora</span>
                <span class="detail-value">{{ formatTime(selected.start_time) }}</span>
              </div>
            </div>

            <div class="detail-row">
              <div class="detail-icon"><FileText :size="18" /></div>
              <div>
                <span class="detail-label">Motivo</span>
                <p class="detail-text">{{ selected.reason }}</p>
              </div>
            </div>

            <div class="detail-row">
              <div class="detail-icon"><Dumbbell :size="18" /></div>
              <div>
                <span class="detail-label">Registrado el</span>
                <span class="detail-value">
                  {{ new Date(selected.created_at).toLocaleString('es-ES') }}
                </span>
              </div>
            </div>

            <div class="modal-actions">
              <button class="btn btn-danger" @click="handleDelete(selected)">
                <Trash2 :size="16" />
                Eliminar registro
              </button>
              <button class="btn btn-primary" @click="closeDetail">Cerrar</button>
            </div>
          </div>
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

.text-info { color: var(--info); }
.text-primary { color: var(--primary); }

/* Filters */
.filters {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  margin-bottom: var(--space-lg);
}

/* Search box — primary action */
.search-box {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
}

.search-icon {
  position: absolute;
  left: 0.95rem;
  color: var(--text-muted);
  pointer-events: none;
}

.search-input {
  width: 100%;
  height: 44px;
  padding: 0 2.75rem 0 2.75rem;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  background: var(--surface-card, var(--white));
  font-size: 0.9375rem;
  color: var(--text-primary);
  transition: all var(--transition-fast);
}

.search-input::placeholder {
  color: var(--text-muted);
}

.search-input:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-subtle);
}

.search-clear {
  position: absolute;
  right: 0.75rem;
  width: 22px;
  height: 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-full);
  color: var(--text-muted);
  background: transparent;
  transition: all var(--transition-fast);
}

.search-clear:hover {
  background: var(--gray-100, var(--gray-50));
  color: var(--text-primary);
}

/* Secondary row: segmented + month + counter + clear */
.filters-secondary {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  flex-wrap: wrap;
}

/* Segmented control for type filter */
.segmented {
  display: inline-flex;
  padding: 4px;
  background: var(--surface-elevated, var(--gray-50));
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  gap: 2px;
}

.segment {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0.45rem 0.85rem;
  border-radius: var(--radius-md);
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  cursor: pointer;
  transition: all var(--transition-fast);
  white-space: nowrap;
}

.segment:hover:not(.active) {
  color: var(--text-primary);
  background: var(--white, var(--surface-card));
}

.segment.active {
  background: var(--white, var(--surface-card));
  color: var(--primary);
  font-weight: 600;
  box-shadow: var(--shadow-sm);
}

/* Month picker — custom-styled wrapper around native input */
.month-picker {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 38px;
  padding: 0 0.85rem;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  background: var(--surface-card, var(--white));
  color: var(--text-secondary);
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: all var(--transition-fast);
  text-transform: capitalize;
}

.month-picker:hover {
  border-color: var(--primary);
  color: var(--primary-dark);
}

.month-picker.active {
  background: var(--primary-subtle);
  border-color: var(--primary);
  color: var(--primary-dark);
}

.month-icon {
  flex-shrink: 0;
}

.month-label {
  white-space: nowrap;
}

.month-clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: var(--radius-full);
  background: transparent;
  color: currentColor;
  opacity: 0.6;
  transition: all var(--transition-fast);
}

.month-clear:hover {
  opacity: 1;
  background: rgba(0, 0, 0, 0.08);
}

/* Native input hidden; the button handles interaction via showPicker(). */
.month-input {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
  border: none;
}

/* Results counter */
.results-count {
  font-size: 0.8125rem;
  color: var(--text-muted);
  margin-left: auto;
  white-space: nowrap;
}

.results-count strong {
  color: var(--text-primary);
  font-weight: 700;
}

/* Clear all link */
.clear-all {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0.4rem 0.75rem;
  border-radius: var(--radius-md);
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--danger);
  background: transparent;
  border: 1px solid transparent;
  transition: all var(--transition-fast);
}

.clear-all:hover {
  background: rgba(239, 68, 68, 0.08);
  border-color: rgba(239, 68, 68, 0.2);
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
  background: var(--surface-card, var(--white));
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
  background: var(--surface-elevated, var(--gray-50));
}

.data-table td {
  padding: var(--space-md);
  font-size: 0.875rem;
  color: var(--text-secondary);
  border-bottom: 1px solid var(--border-light, var(--border-color));
}

.row-clickable {
  cursor: pointer;
  transition: background var(--transition-fast);
}

.row-clickable:hover {
  background: var(--primary-subtle);
}

.name-cell {
  font-weight: 600;
  color: var(--text-primary) !important;
}

.reason-cell {
  max-width: 320px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.actions-cell {
  width: 40px;
  text-align: right;
}

.chevron {
  color: var(--text-muted);
}

.row-clickable:hover .chevron {
  color: var(--primary);
}

/* Mobile cards */
.mobile-cards {
  display: none;
  flex-direction: column;
  gap: var(--space-md);
}

.activity-card {
  cursor: pointer;
  transition: all var(--transition-fast);
}

.activity-card:hover {
  border-color: var(--primary);
  box-shadow: var(--shadow-md);
}

.activity-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: var(--space-sm);
  gap: var(--space-sm);
}

.activity-card-header h4 {
  font-weight: 600;
  color: var(--text-primary);
}

.activity-meta {
  font-size: 0.8125rem;
  color: var(--text-muted);
  margin-top: 2px;
}

.activity-reason {
  font-size: 0.8125rem;
  color: var(--text-secondary);
  line-height: 1.4;
}

/* Loading & empty */
.loading-state,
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

.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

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
  background: var(--surface-card, var(--white));
  border: 1px solid var(--border-color);
  border-radius: var(--radius-xl);
  padding: var(--space-xl);
  width: 100%;
  max-width: 520px;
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

.modal-loading {
  text-align: center;
  padding: var(--space-xl) 0;
  color: var(--text-muted);
}

.detail-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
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

.modal-actions {
  display: flex;
  justify-content: space-between;
  gap: var(--space-sm);
  margin-top: var(--space-sm);
}

@media (max-width: 768px) {
  .stats-row {
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-sm);
  }
  .stat-value { font-size: 1.25rem; }

  .filters-secondary {
    gap: var(--space-xs);
  }

  .segmented {
    width: 100%;
    justify-content: space-between;
  }

  .segment {
    flex: 1;
    justify-content: center;
    padding: 0.5rem 0.5rem;
  }

  .segment span {
    display: none;
  }

  .month-picker {
    flex: 1;
  }

  .results-count {
    order: 3;
    margin-left: 0;
    width: 100%;
    text-align: center;
    padding-top: var(--space-xs);
  }

  .clear-all {
    order: 2;
  }

  .table-wrapper { display: none; }
  .mobile-cards { display: flex; }

  .modal-actions {
    flex-direction: column-reverse;
  }

  .modal-actions .btn {
    width: 100%;
  }
}
</style>
