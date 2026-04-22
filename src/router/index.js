import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Public routes (no auth required)
    {
      path: '/actividad',
      name: 'public-activity',
      component: () => import('@/pages/PublicActivityForm.vue'),
      meta: { public: true },
    },
    {
      path: '/registro-coach',
      name: 'public-coach-register',
      component: () => import('@/pages/PublicCoachRegister.vue'),
      meta: { public: true },
    },
    // Auth
    {
      path: '/login',
      name: 'login',
      component: () => import('@/pages/LoginPage.vue'),
      meta: { public: true, authRedirect: true },
    },
    // Protected routes (admin dashboard)
    {
      path: '/',
      component: () => import('@/layouts/DashboardLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'dashboard',
          component: () => import('@/pages/DashboardPage.vue'),
        },
        {
          path: 'coaches',
          name: 'coaches',
          component: () => import('@/pages/CoachesPage.vue'),
        },
        {
          path: 'actividades',
          name: 'activities',
          component: () => import('@/pages/ActivitiesPage.vue'),
        },
        {
          path: 'mis-pendientes',
          name: 'my-tasks',
          component: () => import('@/pages/MyTasksPage.vue'),
          meta: { requiresSuperAdmin: true },
        },
        {
          path: 'administradores',
          name: 'admins',
          component: () => import('@/pages/AdminsPage.vue'),
          meta: { requiresSuperAdmin: true },
        },
      ],
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()

  // Make sure the session has been hydrated from storage before making
  // auth decisions. Prevents a flash-redirect to /login on page reload.
  if (!auth.initialized) {
    await auth.init()
  }

  if (to.meta.authRedirect && auth.isAuthenticated) {
    return { name: 'dashboard' }
  }

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login' }
  }

  if (to.meta.requiresSuperAdmin && !auth.isSuperAdmin) {
    return { name: 'dashboard' }
  }
})

export default router
