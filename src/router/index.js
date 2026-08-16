import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/login', component: () => import('../views/Login.vue') },
  { path: '/register', component: () => import('../views/Register.vue') },
  { path: '/forgot-password', component: () => import('../views/ForgotPassword.vue') },
  { path: '/reset-password', component: () => import('../views/ForgotPassword.vue') },
  { path: '/forgot-username', component: () => import('../views/ForgotUsername.vue') },
  { path: '/forgot', component: () => import('../views/ForgotPassword.vue') },
  { path: '/', component: () => import('../views/FeedView.vue'), meta: { requiresAuth: true } },
  { path: '/article/:id', component: () => import('../views/ArticleDetail.vue'), meta: { requiresAuth: true } },
  { path: '/create', component: () => import('../views/ArticleCreate.vue'), meta: { requiresAuth: true } },
  { path: '/edit/:id', component: () => import('../views/ArticleCreate.vue'), props: true, meta: { requiresAuth: true } },
  { path: '/user', component: () => import('../views/UserCenter.vue'), meta: { requiresAuth: true } },
  { path: '/feedback', component: () => import('../views/Feedback.vue'), meta: { requiresAuth: true } },
  { path: '/admin', component: () => import('../views/AdminDashboard.vue'), meta: { requiresAuth: true, roles: ['admin'] } },
  { path: '/:pathMatch(.*)*', component: () => import('../views/NotFound.vue'), meta: { requiresAuth: true } }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  if (to.meta.requiresAuth) {
    const token = sessionStorage.getItem('token')
    if (!token) {
      next('/login')
      return
    }
    if (to.meta.roles && !to.meta.roles.includes(sessionStorage.getItem('role'))) {
      next('/')
      return
    }
  }
  next()
})

export default router
