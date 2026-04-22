<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import SidebarNav from '@/components/SidebarNav.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'
import {
  Menu,
  X
} from 'lucide-vue-next'

const auth = useAuthStore()
const route = useRoute()
const sidebarOpen = ref(false)

const pageTitle = computed(() => {
  const titles = {
    'dashboard': 'Dashboard',
    'coaches': 'Coaches',
    'activities': 'Actividades',
    'my-tasks': 'Mis Pendientes',
    'admins': 'Administradores'
  }
  return titles[route.name] || 'Dashboard'
})
</script>

<template>
  <div class="layout">
    <!-- Mobile overlay -->
    <div
      v-if="sidebarOpen"
      class="sidebar-overlay"
      @click="sidebarOpen = false"
    />

    <!-- Sidebar -->
    <SidebarNav
      :open="sidebarOpen"
      @close="sidebarOpen = false"
    />

    <!-- Main content -->
    <div class="main-wrapper">
      <!-- Top bar -->
      <header class="topbar">
        <button class="topbar-menu" @click="sidebarOpen = !sidebarOpen">
          <Menu v-if="!sidebarOpen" :size="22" />
          <X v-else :size="22" />
        </button>
        <h1 class="topbar-title">{{ pageTitle }}</h1>
        <div class="topbar-user">
          <span class="topbar-email">{{ auth.profile?.full_name || auth.user?.email }}</span>
          <span v-if="auth.isSuperAdmin" class="badge badge-success">Super Admin</span>
          <ThemeToggle />
        </div>
      </header>

      <!-- Page content -->
      <main class="main-content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  min-height: 100vh;
}

.sidebar-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.3);
  z-index: 40;
  display: none;
}

.main-wrapper {
  flex: 1;
  margin-left: var(--sidebar-width);
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.topbar {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-md) var(--space-xl);
  background: var(--white);
  border-bottom: 1px solid var(--border-color);
  position: sticky;
  top: 0;
  z-index: 30;
}

.topbar-menu {
  display: none;
  color: var(--text-secondary);
  padding: var(--space-xs);
}

.topbar-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--text-primary);
}

.topbar-user {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.topbar-email {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.main-content {
  flex: 1;
  padding: var(--space-xl);
}

@media (max-width: 768px) {
  .sidebar-overlay {
    display: block;
  }

  .main-wrapper {
    margin-left: 0;
  }

  .topbar-menu {
    display: flex;
  }

  .topbar-email {
    display: none;
  }

  .main-content {
    padding: var(--space-md);
  }
}
</style>
