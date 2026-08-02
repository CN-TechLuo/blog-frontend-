import { createRouter, createWebHistory } from 'vue-router'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import ArticleList from '../views/ArticleList.vue'
import ArticleDetail from '../views/ArticleDetail.vue'
import ArticleCreate from '../views/ArticleCreate.vue'
import UserCenter from '../views/UserCenter.vue'
import Feedback from '../views/Feedback.vue'

const routes = [
  { path: '/login', component: Login },
  { path: '/register', component: Register },
  { path: '/', component: ArticleList, meta: { requiresAuth: true } },
  { path: '/article/:id', component: ArticleDetail, meta: { requiresAuth: true } },
  { path: '/create', component: ArticleCreate, meta: { requiresAuth: true } },
  { path: '/edit/:id', component: ArticleCreate, props: true, meta: { requiresAuth: true } },
  { path: '/user', component: UserCenter, meta: { requiresAuth: true } },
  { path: '/feedback', component: Feedback, meta: { requiresAuth: true } }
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
    } else {
      next()
    }
  } else {
    next()
  }
})

export default router
