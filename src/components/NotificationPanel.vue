<template>
  <div class="notification-panel">
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="list.length === 0" class="empty">暂无消息</div>
    <template v-else>
      <div v-for="item in list" :key="item.id" class="notif-item" :class="{ unread: !item.isRead }" @click="handleClick(item)">
        <el-avatar :size="32" :style="{ background: avatarColor(item.fromUserId) }">{{ item.fromUsername ? item.fromUsername.charAt(0) : '系' }}</el-avatar>
        <div class="notif-content">
          <p><strong>{{ item.fromUsername || '系统' }}</strong> {{ notifText(item) }}</p>
          <span class="notif-time">{{ formatTime(item.createTime) }}</span>
        </div>
        <span v-if="!item.isRead" class="unread-dot"></span>
      </div>
    </template>
    <div v-if="list.length > 0" style="text-align:center;margin-top:10px">
      <el-button size="small" text @click="markAll">全部已读</el-button>
    </div>
  </div>
</template>

<script>
import http from '@/utils/http'
import { ElMessage } from 'element-plus'

const COLORS = ['#409EFF','#67C23A','#E6A23C','#F56C6C','#909399']

export default {
  name: 'NotificationPanel',
  emits: ['close', 'update-count'],
  data() { return { list: [], loading: false } },
  mounted() { this.load() },
  methods: {
    async load() {
      this.loading = true
      try { const r = await http.get('/notification', { params: { page: 1, pageSize: 20 } }); if (r.data.success) this.list = r.data.data.data } catch (e) {} finally { this.loading = false }
    },
    notifText(item) {
      const map = { like: '赞了你的文章', comment: '评论了你的文章', follow: '关注了你', bookmark: '收藏了你的文章' }
      return map[item.type] || item.content || '有新消息'
    },
    async handleClick(item) {
      if (!item.isRead) {
        try {
          await http.put(`/notification/${item.id}/read`)
          item.isRead = true
          const r = await http.get('/notification/unread-count')
          this.$emit('update-count', r.data.data || 0)
        } catch (e) {}
      }
      if (item.articleId) { this.$router.push(`/article/${item.articleId}`); this.$emit('close') }
    },
    async markAll() {
      try { await http.put('/notification/read-all'); this.list.forEach(n => n.isRead = true); this.$emit('update-count', 0); ElMessage.success('已全部标为已读') } catch (e) {}
    },
    avatarColor(id) { return COLORS[(id || 0) % COLORS.length] },
    formatTime(t) { if (!t) return ''; const d = new Date(t); const now = new Date(); const diff = now - d; if (diff < 60000) return '刚刚'; if (diff < 3600000) return Math.floor(diff/60000)+'分钟前'; if (diff < 86400000) return Math.floor(diff/3600000)+'小时前'; return `${d.getMonth()+1}-${d.getDate()}` }
  }
}
</script>

<style scoped>
.notif-item { display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--border); cursor: pointer; position: relative; }
.notif-item:hover { background: var(--border); margin: 0 -10px; padding: 10px; border-radius: 8px; }
.notif-item.unread { background: rgba(64,158,255,0.05); margin: 0 -10px; padding: 10px; border-radius: 8px; }
.notif-content { flex: 1; min-width: 0; }
.notif-content p { font-size: 13px; color: var(--text); margin-bottom: 2px; }
.notif-time { font-size: 11px; color: var(--text-secondary); }
.unread-dot { width: 8px; height: 8px; background: #f56c6c; border-radius: 50%; }
.empty, .loading { text-align: center; color: var(--text-secondary); padding: 30px 0; }
</style>
