import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/login', component: () => import('../views/Login.vue'), meta: { guestOnly: true, title: '登录' } },
  { path: '/register', component: () => import('../views/Register.vue'), meta: { guestOnly: true, title: '注册' } },
  { path: '/forgot-password', component: () => import('../views/ForgotPassword.vue'), meta: { guestOnly: true, title: '找回密码' } },
  { path: '/reset-password', component: () => import('../views/ForgotPassword.vue'), meta: { guestOnly: true, title: '重置密码' } },
  { path: '/forgot-username', component: () => import('../views/ForgotUsername.vue'), meta: { guestOnly: true, title: '找回账号' } },
  { path: '/forgot', component: () => import('../views/ForgotPassword.vue'), meta: { guestOnly: true, title: '找回密码' } },
  { path: '/agreement', component: () => import('../views/Agreement.vue'), meta: { title: '用户协议' } },
  { path: '/privacy', component: () => import('../views/Privacy.vue'), meta: { title: '隐私政策' } },
  { path: '/', component: () => import('../views/FeedView.vue'), meta: { title: '首页' } },
  { path: '/article/:id', component: () => import('../views/ArticleDetail.vue'), meta: { title: '文章详情' } },
  { path: '/create', component: () => import('../views/ArticleCreate.vue'), meta: { requiresAuth: true, title: '发布文章' } },
  { path: '/edit/:id', component: () => import('../views/ArticleCreate.vue'), props: true, meta: { requiresAuth: true, title: '编辑文章' } },
  { path: '/user', component: () => import('../views/UserCenter.vue'), meta: { requiresAuth: true, title: '个人中心' } },
  { path: '/feedback', component: () => import('../views/Feedback.vue'), meta: { requiresAuth: true, title: '帮助反馈' } },
  { path: '/admin', component: () => import('../views/AdminDashboard.vue'), meta: { requiresAuth: true, roles: ['admin'], title: '管理后台' } },
  { path: '/:pathMatch(.*)*', component: () => import('../views/NotFound.vue'), meta: { title: '页面不存在' } }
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

router.afterEach((to) => {
  document.title = to.meta?.title ? `${to.meta.title} - 博客系统` : '博客系统'
})

export default router
