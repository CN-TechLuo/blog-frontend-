import axios from 'axios'
import router from '@/router'
import { ElMessage } from 'element-plus'

const http = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
})

http.interceptors.request.use(config => {
  const token = sessionStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  }
  return config
})

let refreshPromise = null

async function tryRefresh() {
  const refreshToken = sessionStorage.getItem('refreshToken')
  if (!refreshToken) return null
  try {
    const r = await axios.post('/api/user/refresh', { refreshToken }, { timeout: 15000 })
    if (r.data && r.data.success && r.data.data && r.data.data.token) {
      sessionStorage.setItem('token', r.data.data.token)
      if (r.data.data.refreshToken) sessionStorage.setItem('refreshToken', r.data.data.refreshToken)
      return r.data.data.token
    }
  } catch (e) {}
  return null
}

function forceLogout() {
  sessionStorage.removeItem('token')
  sessionStorage.removeItem('refreshToken')
  if (router.currentRoute.value.path !== '/login') {
    router.push('/login')
    ElMessage.error('登录已过期，请重新登录')
  }
}

http.interceptors.response.use(
  response => response,
  async error => {
    const status = error.response?.status
    const original = error.config
    if (status === 401 && original && !original._retried) {
      original._retried = true
      if (!refreshPromise) {
        refreshPromise = tryRefresh().finally(() => { refreshPromise = null })
      }
      const newToken = await refreshPromise
      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`
        return http(original)
      }
      forceLogout()
    }
    return Promise.reject(error)
  }
)

export default http
