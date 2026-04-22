<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useActivitiesStore } from '@/stores/activities'
import { useTasksStore } from '@/stores/tasks'
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  User,
  CheckCircle2,
  Circle,
  Dumbbell,
  ClipboardList
} from 'lucide-vue-next'

const auth = useAuthStore()
const router = useRouter()
const activitiesStore = useActivitiesStore()
const tasksStore = useTasksStore()

function openActivity(activity) {
  router.push({ name: 'activities', query: { id: activity.id } })
}

function openTask(task) {
  router.push({ name: 'my-tasks', query: { id: task.id } })
}

const currentDate = ref(new Date())
const selectedDate = ref(null)
const monthActivities = ref([])
const monthTasks = ref([])
const dayActivities = ref([])
const dayTasks = ref([])
const loading = ref(false)

const year = computed(() => currentDate.value.getFullYear())
const month = computed(() => currentDate.value.getMonth())

const monthName = computed(() => {
  return currentDate.value.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
})

const weekDays = ['Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab', 'Dom']

const calendarDays = computed(() => {
  const firstDay = new Date(year.value, month.value, 1)
  const lastDay = new Date(year.value, month.value + 1, 0)
  const startOffset = (firstDay.getDay() + 6) % 7
  const days = []

  for (let i = startOffset - 1; i >= 0; i--) {
    const d = new Date(year.value, month.value, -i)
    days.push({ date: d, day: d.getDate(), currentMonth: false })
  }

  for (let i = 1; i <= lastDay.getDate(); i++) {
    const d = new Date(year.value, month.value, i)
    days.push({ date: d, day: i, currentMonth: true })
  }

  const remaining = 42 - days.length
  for (let i = 1; i <= remaining; i++) {
    const d = new Date(year.value, month.value + 1, i)
    days.push({ date: d, day: i, currentMonth: false })
  }

  return days
})

function formatDateStr(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getDateEvents(date) {
  const dateStr = formatDateStr(date)
  const acts = monthActivities.value.filter(a => a.activity_date === dateStr)
  const tsks = auth.isSuperAdmin
    ? monthTasks.value.filter(t => t.task_date === dateStr)
    : []
  return { activities: acts.length, tasks: tsks.length }
}

function isToday(date) {
  const today = new Date()
  return date.getDate() === today.getDate()
    && date.getMonth() === today.getMonth()
    && date.getFullYear() === today.getFullYear()
}

function isSelected(date) {
  if (!selectedDate.value) return false
  return formatDateStr(date) === formatDateStr(selectedDate.value)
}

async function selectDate(day) {
  selectedDate.value = day.date
  const dateStr = formatDateStr(day.date)
  loading.value = true

  try {
    const [acts, tsks] = await Promise.all([
      activitiesStore.fetchActivitiesByDate(dateStr),
      auth.isSuperAdmin ? tasksStore.fetchTasksByDate(dateStr) : Promise.resolve([])
    ])
    dayActivities.value = acts
    dayTasks.value = tsks
  } catch (err) {
    console.error('Error loading day data:', err)
    dayActivities.value = []
    dayTasks.value = []
  } finally {
    loading.value = false
  }
}

function prevMonth() {
  currentDate.value = new Date(year.value, month.value - 1, 1)
}

function nextMonth() {
  currentDate.value = new Date(year.value, month.value + 1, 1)
}

function goToday() {
  currentDate.value = new Date()
  const today = new Date()
  selectDate({ date: today })
}

function formatTime(time) {
  if (!time) return ''
  const [h, m] = time.split(':')
  const hour = parseInt(h)
  const ampm = hour >= 12 ? 'PM' : 'AM'
  const h12 = hour % 12 || 12
  return `${h12}:${m} ${ampm}`
}

const selectedDateFormatted = computed(() => {
  if (!selectedDate.value) return ''
  return selectedDate.value.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
})

async function loadMonthData() {
  const m = month.value + 1
  try {
    const [acts, tsks] = await Promise.all([
      activitiesStore.fetchActivitiesByMonth(year.value, m),
      auth.isSuperAdmin ? tasksStore.fetchTasksByMonth(year.value, m) : Promise.resolve([])
    ])
    monthActivities.value = acts
    monthTasks.value = tsks
  } catch (err) {
    console.error('Error loading month data:', err)
    monthActivities.value = []
    monthTasks.value = []
  }
}

watch([year, month], loadMonthData)

onMounted(async () => {
  await loadMonthData()
  selectDate({ date: new Date() })
})
</script>

<template>
  <div class="dashboard">
    <!-- Calendar -->
    <div class="calendar-section">
      <div class="card">
        <!-- Calendar header -->
        <div class="calendar-header">
          <h2 class="calendar-month">{{ monthName }}</h2>
          <div class="calendar-controls">
            <button class="btn btn-sm btn-secondary" @click="goToday">Hoy</button>
            <button class="cal-nav" @click="prevMonth">
              <ChevronLeft :size="20" />
            </button>
            <button class="cal-nav" @click="nextMonth">
              <ChevronRight :size="20" />
            </button>
          </div>
        </div>

        <!-- Week days -->
        <div class="calendar-grid week-header">
          <div v-for="day in weekDays" :key="day" class="week-day">{{ day }}</div>
        </div>

        <!-- Calendar days -->
        <div class="calendar-grid">
          <button
            v-for="(day, index) in calendarDays"
            :key="index"
            class="calendar-day"
            :class="{
              'other-month': !day.currentMonth,
              'today': isToday(day.date),
              'selected': isSelected(day.date)
            }"
            @click="selectDate(day)"
          >
            <span class="day-number">{{ day.day }}</span>
            <div v-if="day.currentMonth" class="day-dots">
              <span
                v-if="getDateEvents(day.date).activities > 0"
                class="dot dot-activity"
              />
              <span
                v-if="getDateEvents(day.date).tasks > 0"
                class="dot dot-task"
              />
            </div>
          </button>
        </div>
      </div>
    </div>

    <!-- Day detail -->
    <div class="day-detail">
      <div class="card">
        <div class="detail-header">
          <Calendar :size="20" class="text-primary" />
          <h3>{{ selectedDateFormatted || 'Selecciona un dia' }}</h3>
        </div>

        <div v-if="loading" class="detail-loading">
          Cargando...
        </div>

        <div v-else-if="selectedDate">
          <!-- Activities -->
          <div class="detail-section">
            <div class="section-title">
              <Dumbbell :size="16" />
              <span>Actividades ({{ dayActivities.length }})</span>
            </div>

            <div v-if="dayActivities.length === 0" class="empty-state-sm">
              Sin actividades registradas
            </div>

            <div v-else class="event-list">
              <button
                v-for="activity in dayActivities"
                :key="activity.id"
                type="button"
                class="event-card event-activity event-clickable"
                @click="openActivity(activity)"
                :title="'Ver detalle de la actividad'"
              >
                <div class="event-time">
                  <Clock :size="14" />
                  {{ formatTime(activity.start_time) }}
                </div>
                <div class="event-info">
                  <div class="event-title">
                    <User :size="14" />
                    {{ activity.coach?.full_name || 'Coach' }}
                  </div>
                  <p class="event-desc">{{ activity.reason }}</p>
                </div>
              </button>
            </div>
          </div>

          <!-- Admin Tasks (super admin only) -->
          <div v-if="auth.isSuperAdmin" class="detail-section">
            <div class="section-title">
              <ClipboardList :size="16" />
              <span>Mis Pendientes ({{ dayTasks.length }})</span>
            </div>

            <div v-if="dayTasks.length === 0" class="empty-state-sm">
              Sin pendientes para este dia
            </div>

            <div v-else class="event-list">
              <button
                v-for="task in dayTasks"
                :key="task.id"
                type="button"
                class="event-card event-task event-clickable"
                :class="{ completed: task.is_completed }"
                @click="openTask(task)"
                :title="'Ver detalle del pendiente'"
              >
                <component
                  :is="task.is_completed ? CheckCircle2 : Circle"
                  :size="18"
                  class="task-icon"
                />
                <div class="event-info">
                  <div class="event-title" :class="{ 'line-through': task.is_completed }">
                    <span v-if="task.task_time" class="task-hour">
                      <Clock :size="12" />
                      {{ formatTime(task.task_time) }}
                    </span>
                    {{ task.title }}
                  </div>
                  <p v-if="task.description" class="event-desc">{{ task.description }}</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dashboard {
  display: grid;
  grid-template-columns: 1fr 380px;
  gap: var(--space-xl);
  align-items: start;
}

/* Calendar */
.calendar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-lg);
}

.calendar-month {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-primary);
  text-transform: capitalize;
}

.calendar-controls {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.cal-nav {
  width: 34px;
  height: 34px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  background: var(--gray-50);
  border: 1px solid var(--border-color);
  transition: all var(--transition-fast);
}

.cal-nav:hover {
  color: var(--primary-dark);
  border-color: var(--primary);
  background: var(--primary-subtle);
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
}

.week-header {
  margin-bottom: var(--space-xs);
}

.week-day {
  text-align: center;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-muted);
  padding: var(--space-sm) 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.calendar-day {
  aspect-ratio: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md);
  gap: 4px;
  transition: all var(--transition-fast);
  position: relative;
  background: transparent;
  color: var(--text-primary);
}

.calendar-day:hover {
  background: var(--gray-50);
}

.calendar-day.other-month {
  color: var(--gray-300);
}

.calendar-day.today {
  background: var(--primary-subtle);
  border: 1px solid var(--primary);
}

.calendar-day.today .day-number {
  color: var(--primary-dark);
  font-weight: 700;
}

.calendar-day.selected {
  background: var(--primary);
  color: var(--white);
}

.calendar-day.selected .day-number {
  color: var(--white);
  font-weight: 700;
}

.day-number {
  font-size: 0.875rem;
  font-weight: 500;
}

.day-dots {
  display: flex;
  gap: 3px;
}

.dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
}

.dot-activity {
  background: var(--info);
}

.dot-task {
  background: var(--warning);
}

.calendar-day.selected .dot-activity,
.calendar-day.selected .dot-task {
  background: var(--white);
}

/* Day detail */
.detail-header {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin-bottom: var(--space-lg);
  padding-bottom: var(--space-md);
  border-bottom: 1px solid var(--border-color);
}

.detail-header h3 {
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary);
  text-transform: capitalize;
}

.text-primary {
  color: var(--primary);
}

.detail-loading {
  text-align: center;
  color: var(--text-muted);
  padding: var(--space-xl) 0;
}

.detail-section {
  margin-bottom: var(--space-lg);
}

.detail-section:last-child {
  margin-bottom: 0;
}

.section-title {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-secondary);
  margin-bottom: var(--space-md);
}

.empty-state-sm {
  text-align: center;
  color: var(--text-muted);
  font-size: 0.8125rem;
  padding: var(--space-md);
  background: var(--gray-50);
  border-radius: var(--radius-md);
}

.event-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.event-card {
  display: flex;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  background: var(--gray-50);
  border-left: 3px solid;
  width: 100%;
  text-align: left;
}

.event-clickable {
  cursor: pointer;
  transition: all var(--transition-fast);
}

.event-clickable:hover {
  background: var(--primary-subtle);
  transform: translateX(2px);
}

.event-activity {
  border-left-color: var(--info);
}

.event-task {
  border-left-color: var(--warning);
  align-items: flex-start;
}

.event-task.completed {
  opacity: 0.5;
  border-left-color: var(--gray-300);
}

.event-time {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.75rem;
  color: var(--info);
  white-space: nowrap;
  padding-top: 2px;
}

.event-info {
  flex: 1;
  min-width: 0;
}

.event-title {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--text-primary);
}

.event-desc {
  font-size: 0.75rem;
  color: var(--text-muted);
  margin-top: 2px;
  line-height: 1.4;
}

.task-icon {
  color: var(--warning);
  flex-shrink: 0;
  margin-top: 2px;
}

.event-task.completed .task-icon {
  color: var(--gray-300);
}

.line-through {
  text-decoration: line-through;
  opacity: 0.7;
}

.task-hour {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--warning);
  background: var(--warning-subtle, rgba(245, 158, 11, 0.12));
  padding: 1px 6px;
  border-radius: var(--radius-sm);
  margin-right: 4px;
}

@media (max-width: 1024px) {
  .dashboard {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .calendar-month {
    font-size: 1rem;
  }

  .day-number {
    font-size: 0.75rem;
  }
}
</style>
