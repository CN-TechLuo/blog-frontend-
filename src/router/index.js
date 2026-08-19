import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/login', component: () => import('../views/Login.vue'), meta: { guestOnly: true } },
  { path: '/register', component: () => import('../views/Register.vue'), meta: { guestOnly: true } },
  { path: '/forgot-password', component: () => import('../views/ForgotPassword.vue'), meta: { guestOnly: true } },
  { path: '/reset-password', component: () => import('../views/ForgotPassword.vue'), meta: { guestOnly: true } },
  { path: '/forgot-username', component: () => import('../views/ForgotUsername.vue'), meta: { guestOnly: true } },
  { path: '/forgot', component: () => import('../views/ForgotPassword.vue'), meta: { guestOnly: true } },
  { path: '/agreement', component: () => import('../views/Agreement.vue') },
  { path: '/privacy', component: () => import('../views/Privacy.vue') },
  { path: '/', component: () => import('../views/FeedView.vue') },
  { path: '/article/:id', component: () => import('../views/ArticleDetail.vue') },
  { path: '/create', component: () => import('../views/ArticleCreate.vue'), meta: { requiresAuth: true } },
  { path: '/edit/:id', component: () => import('../views/ArticleCreate.vue'), props: true, meta: { requiresAuth: true } },
  { path: '/user', component: () => import('../views/UserCenter.vue'), meta: { requiresAuth: true } },
  { path: '/feedback', component: () => import('../views/Feedback.vue'), meta: { requiresAuth: true } },
  { path: '/admin', component: () => import('../views/AdminDashboard.vue'), meta: { requiresAuth: true, roles: ['admin'] } },
  { path: '/:pathMatch(.*)*', component: () => import('../views/NotFound.vue') }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const token = sessionStorage.getItem('token')
  if (to.meta.requiresAuth && !token) {
    next({ path: '/login', query: { redirect: to.fullPath } })
    return
  }
  if (to.meta.roles && !to.meta.roles.includes(sessionStorage.getItem('role'))) {
    next('/')
    return
  }
  if (to.meta.guestOnly && token) {
    next('/')
    return
  }
  next()
})

export default router
