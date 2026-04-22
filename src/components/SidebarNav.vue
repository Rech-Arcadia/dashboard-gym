<script setup>
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  LogOut,
  Dumbbell,
  ShieldCheck,
  Activity
} from 'lucide-vue-next'

defineProps({
  open: Boolean
})

const emit = defineEmits(['close'])

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const navItems = [
  { name: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { name: 'coaches', label: 'Coaches', icon: Users },
  { name: 'activities', label: 'Actividades', icon: Activity }
]

async function handleLogout() {
  await auth.logout()
  router.push({ name: 'login' })
}

function navigate(name) {
  router.push({ name })
  emit('close')
}
</script>

<template>
  <aside class="sidebar" :class="{ open }">
    <!-- Logo -->
    <div class="sidebar-brand" @click="navigate('dashboard')">
      <div class="brand-icon">
        <Dumbbell :size="28" />
      </div>
      <span class="brand-text">GYM<span class="brand-accent">Panel</span></span>
    </div>

    <!-- Navigation -->
    <nav class="sidebar-nav">
      <button
        v-for="item in navItems"
        :key="item.name"
        class="nav-item"
        :class="{ active: route.name === item.name }"
        @click="navigate(item.name)"
      >
        <component :is="item.icon" :size="20" />
        <span>{{ item.label }}</span>
      </button>

      <!-- Super admin only -->
      <template v-if="auth.isSuperAdmin">
        <div class="nav-divider">
          <span>Super Admin</span>
        </div>

        <button
          class="nav-item"
          :class="{ active: route.name === 'my-tasks' }"
          @click="navigate('my-tasks')"
        >
          <ClipboardList :size="20" />
          <span>Mis Pendientes</span>
        </button>

        <button
          class="nav-item"
          :class="{ active: route.name === 'admins' }"
          @click="navigate('admins')"
        >
          <ShieldCheck :size="20" />
          <span>Administradores</span>
        </button>
      </template>
    </nav>

    <!-- Logout -->
    <div class="sidebar-footer">
      <button class="nav-item logout-btn" @click="handleLogout">
        <LogOut :size="20" />
        <span>Cerrar Sesion</span>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: var(--sidebar-width);
  background: var(--white);
  border-right: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  z-index: 50;
  transition: transform var(--transition-base);
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-lg) var(--space-lg);
  cursor: pointer;
  border-bottom: 1px solid var(--border-color);
}

.brand-icon {
  width: 42px;
  height: 42px;
  background: var(--primary);
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--white);
  flex-shrink: 0;
}

.brand-text {
  font-size: 1.25rem;
  font-weight: 800;
  color: var(--text-primary);
  letter-spacing: -0.025em;
}

.brand-accent {
  color: var(--primary);
}

.sidebar-nav {
  flex: 1;
  padding: var(--space-md);
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.nav-item {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: 0.625rem var(--space-md);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  font-weight: 500;
  font-size: 0.9rem;
  transition: all var(--transition-fast);
  width: 100%;
  text-align: left;
}

.nav-item:hover {
  background: var(--primary-subtle);
  color: var(--primary-dark);
}

.nav-item.active {
  background: var(--primary);
  color: var(--white);
  font-weight: 600;
}

.nav-divider {
  padding: var(--space-sm) var(--space-md);
  margin-top: var(--space-sm);
}

.nav-divider span {
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
}

.sidebar-footer {
  padding: var(--space-md);
  border-top: 1px solid var(--border-color);
}

.logout-btn:hover {
  background: rgba(239, 68, 68, 0.08);
  color: var(--danger);
}

@media (max-width: 768px) {
  .sidebar {
    transform: translateX(-100%);
    box-shadow: var(--shadow-lg);
  }

  .sidebar.open {
    transform: translateX(0);
  }
}
</style>
