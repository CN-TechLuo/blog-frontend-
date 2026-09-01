<template>
  <div :class="['app-shell', { dark: isDark }]">
    <header class="app-header">
      <div class="header-left">
        <span class="logo" @click="$router.push('/')">📝 智能博客</span>
      </div>
      <div class="header-center">
        <el-input v-model="searchKeyword" placeholder="搜索文章..." size="small" style="width: 260px" clearable @keyup.enter="goSearch" @clear="clearSearch">
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
      </div>
      <div class="header-right">
        <template v-if="loggedIn">
          <el-badge :value="unreadCount" :hidden="unreadCount === 0" :max="99">
            <el-button circle size="small" @click="showNotifications = true"><el-icon><Bell /></el-icon></el-button>
          </el-badge>
          <el-button v-if="userRole === 'admin'" size="small" @click="$router.push('/admin')" class="btn-admin">🛡️</el-button>
          <el-button circle size="small" @click="toggleDark"><el-icon><Moon v-if="!isDark" /><Sunny v-else /></el-icon></el-button>
          <el-avatar :size="28" :src="userAvatar" :style="{ background: userAvatar ? 'transparent' : '#e8e8e8' }" @click="$router.push('/user')">
            {{ userAvatar ? '' : userInitial }}
          </el-avatar>
          <el-button size="small" @click="logout">退出</el-button>
        </template>
        <template v-else>
          <el-button circle size="small" @click="toggleDark"><el-icon><Moon v-if="!isDark" /><Sunny v-else /></el-icon></el-button>
          <el-button size="small" @click="$router.push('/login')">登录</el-button>
          <el-button size="small" type="primary" round @click="$router.push('/register')">注册</el-button>
        </template>
      </div>
    </header>
    <main class="app-main">
      <router-view v-slot="{ Component }">
        <transition name="page" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
    <el-dialog v-model="showNotifications" title="消息通知" width="420px" :close-on-click-modal="true">
      <NotificationPanel @close="showNotifications = false" @update-count="unreadCount = $event" />
    </el-dialog>
    <transition name="splash">
      <div v-if="splash" class="entry-splash">
        <div class="splash-logo">📝</div>
        <div class="splash-title">智能博客</div>
        <div class="splash-bar"><span></span></div>
      </div>
    </transition>
  </div>
</template>

<script>
import { Search, Bell, Moon, Sunny } from '@element-plus/icons-vue'
import NotificationPanel from './components/NotificationPanel.vue'
import http from '@/utils/http'

export default {
  name: 'App',
  components: { Search, Bell, Moon, Sunny, NotificationPanel },
  data() {
    return {
      isDark: sessionStorage.getItem('dark') === 'true',
      searchKeyword: '',
      unreadCount: 0,
      showNotifications: false,
      userInitial: 'U',
      userAvatar: '',
      userRole: 'user',
      loggedIn: !!sessionStorage.getItem('token'),
      splash: true
    }
  },
  mounted() {
    this.applyTheme()
    this.loadUser()
    this.fetchUnread()
    this.unreadTimer = setInterval(() => { if (sessionStorage.getItem('token')) this.fetchUnread() }, 30000)
    document.addEventListener('visibilitychange', this.onVisibility)
    this.splashTimer = setTimeout(() => { this.splash = false }, 1600)
  },
  beforeUnmount() {
    clearInterval(this.unreadTimer)
    clearTimeout(this.splashTimer)
    document.removeEventListener('visibilitychange', this.onVisibility)
  },
  methods: {
    onVisibility() { if (!document.hidden) this.fetchUnread() },
    applyTheme() {
      document.documentElement.classList.toggle('dark', this.isDark)
    },
    async loadUser() {
      this.loggedIn = !!sessionStorage.getItem('token')
      if (!this.loggedIn) return
      try {
        const r = await http.get('/user/me')
        if (r.data.success) {
          this.userInitial = r.data.data.username.charAt(0).toUpperCase()
          this.userAvatar = r.data.data.avatarUrl || sessionStorage.getItem('avatar') || ''
          this.userRole = r.data.data.role || 'user'
          sessionStorage.setItem('role', this.userRole)
          sessionStorage.setItem('nickname', r.data.data.nickname || r.data.data.username)
        }
      } catch (e) {}
    },
    async fetchUnread() {
      if (!sessionStorage.getItem('token')) return
      try {
        const r = await http.get('/notification/unread-count')
        if (r.data.success) this.unreadCount = r.data.data || 0
      } catch (e) {}
    },
    toggleDark() {
      this.isDark = !this.isDark
      sessionStorage.setItem('dark', this.isDark)
      this.applyTheme()
    },
    goSearch() {
      if (!this.searchKeyword.trim()) return
      this.$router.push({ path: '/', query: { kw: this.searchKeyword.trim() } })
      this.searchKeyword = ''
    },
    clearSearch() {
      this.searchKeyword = ''
      if (this.$route.path === '/' && this.$route.query.kw) this.$router.push('/')
    },
    async logout() {
      try {
        await http.post('/user/logout')
      } catch (e) {}
      const dark = sessionStorage.getItem('dark')
      const keepDark = dark === 'true'
      sessionStorage.removeItem('token')
      sessionStorage.removeItem('refreshToken')
      sessionStorage.removeItem('username')
      sessionStorage.removeItem('userId')
      sessionStorage.removeItem('nickname')
      sessionStorage.removeItem('role')
      sessionStorage.removeItem('avatar')
      if (keepDark) sessionStorage.setItem('dark', 'true')
      this.loggedIn = false
      this.userRole = 'user'
      this.userAvatar = ''
      this.unreadCount = 0
      this.$router.push('/login')
    }
  },
  watch: {
    $route() {
      this.loggedIn = !!sessionStorage.getItem('token')
      if (this.loggedIn) this.loadUser()
    }
  }
}
</script>

<style>
:root {
  --bg: #f5f6fa;
  --card-bg: #fff;
  --text: #333;
  --text-secondary: #999;
  --border: #eee;
  --primary: #409EFF;
  --danger: #f56c6c;
  --header-bg: #fff;
  --danger: #f56c6c;
  --shadow: 0 2px 12px rgba(0,0,0,0.06);
  --hover-shadow: 0 4px 20px rgba(0,0,0,0.12);
  --mask: rgba(255,255,255,0.5);
}
html.dark {
  --bg: #1a1a2e;
  --card-bg: #16213e;
  --text: #e0e0e0;
  --text-secondary: #888;
  --border: #2a2a4a;
  --header-bg: #0f3460;
  --danger: #f78989;
  --shadow: 0 2px 12px rgba(0,0,0,0.3);
  --hover-shadow: 0 4px 20px rgba(0,0,0,0.5);
  --mask: rgba(0,0,0,0.5);
}
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'PingFang SC', 'Microsoft YaHei', sans-serif; background: var(--bg); color: var(--text); transition: background 0.3s, color 0.3s; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; letter-spacing: 0.15px; }

.app-header { display: flex; align-items: center; justify-content: space-between; height: 52px; padding: 0 24px; background: var(--header-bg); border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 100; backdrop-filter: blur(10px); }
.header-left .logo { font-size: 18px; font-weight: 700; cursor: pointer; background: linear-gradient(135deg, #667eea, #764ba2); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.header-right { display: flex; align-items: center; gap: 10px; }
.btn-admin { background: var(--danger); color: #fff; border-color: transparent; }
.btn-admin:hover, .btn-admin:focus { background: #f78989; color: #fff; }

/* 鍝嶅簲寮忛《閮ㄥ鑸?*/
@media (max-width: 768px) {
  .app-header { padding: 0 12px; }
  .header-center .el-input { width: 40vw; max-width: 160px; }
  .header-right { gap: 6px; }
}
.app-main { min-height: calc(100vh - 52px); }

.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* 页面切换过渡 */
.page-enter-active, .page-leave-active { transition: opacity 0.25s ease, transform 0.25s ease; }
.page-enter-from { opacity: 0; transform: translateY(10px); }
.page-leave-to { opacity: 0; transform: translateY(-6px); }

/* 入场动画 */
.entry-splash { position: fixed; inset: 0; z-index: 9999; display: flex; flex-direction: column; align-items: center; justify-content: center; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
.splash-logo { font-size: 64px; animation: splash-bounce 0.9s ease; }
.splash-title { color: #fff; font-size: 26px; font-weight: 700; margin: 16px 0 24px; letter-spacing: 6px; text-shadow: 0 2px 8px rgba(0,0,0,0.25); animation: splash-fade 1.1s ease; }
.splash-bar { width: 160px; height: 4px; border-radius: 2px; background: rgba(255,255,255,0.25); overflow: hidden; }
.splash-bar span { display: block; height: 100%; width: 40%; background: #fff; border-radius: 2px; animation: splash-load 1.1s ease infinite; }
@keyframes splash-load { 0% { transform: translateX(-100%); } 100% { transform: translateX(400%); } }
@keyframes splash-bounce { 0% { transform: scale(0) rotate(-20deg); opacity: 0; } 60% { transform: scale(1.15) rotate(5deg); opacity: 1; } 100% { transform: scale(1) rotate(0); } }
@keyframes splash-fade { 0% { opacity: 0; transform: translateY(14px); } 100% { opacity: 1; transform: translateY(0); } }
.splash-leave-active { transition: opacity 0.5s ease; }
.splash-leave-to { opacity: 0; }
</style>
