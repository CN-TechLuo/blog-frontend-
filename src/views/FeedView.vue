<template>
  <div class="feed-container">
    <header class="hero">
      <div class="hero-inner">
        <h1 class="hero-title">记录 · 分享 · 遇见</h1>
        <p class="hero-sub">一个专注内容与思考的博客社区</p>
      </div>
    </header>

    <div class="feed-tabs">
      <button v-for="tab in tabs" :key="tab.value" :class="['tab-btn', { active: activeTab === tab.value }]" @click="handleTabChange(tab.value)">
        {{ tab.icon }} {{ tab.label }}
      </button>
      <div style="flex:1;text-align:right;display:flex;gap:8px;justify-content:flex-end">
        <el-button type="primary" size="small" @click="$router.push('/create')" round>✏️ 发文章</el-button>
        <el-button size="small" @click="$router.push('/feedback')" round>帮助反馈</el-button>
      </div>
    </div>

    <div class="feed-grid" v-loading="loading" element-loading-text="加载中...">
      <template v-if="!loading">
        <article v-for="item in articles" :key="item.id" class="card" @click="$router.push(`/article/${item.id}`)">
          <div class="card-cover" :style="{ background: item.coverUrl ? 'none' : gradients[item.id % gradients.length] }">
            <img v-if="item.coverUrl" :src="item.coverUrl" class="cover-img" />
            <span class="card-category">文章</span>
            <span class="card-time">{{ readingTime(item) }} 分钟阅读</span>
          </div>
          <div class="card-body">
            <h3 class="card-title">
              {{ item.title }}
              <el-tag v-if="item.aiGenerated" type="warning" size="small" effect="plain" class="ai-gen-mini">AI</el-tag>
            </h3>
            <div class="card-meta">
              <el-avatar :size="20" :src="item.authorAvatar" :style="{ background: item.authorAvatar ? 'transparent' : '#e8e8e8' }">
                {{ item.authorAvatar ? '' : (item.authorName || '匿').charAt(0) }}
              </el-avatar>
              <span class="author">{{ item.authorName || '匿名' }}</span>
              <span class="dot">·</span>
              <span>{{ formatDate(item.createTime) }}</span>
            </div>
            <p class="card-excerpt"></p>
            <div class="card-footer">
              <span class="stat"><el-icon><View /></el-icon> {{ item.viewCount || 0 }}</span>
              <span class="stat" :class="{ liked: item.isLiked }" @click.stop="toggleLike(item)"><el-icon><Pointer /></el-icon> {{ item.likeCount || 0 }}</span>
              <span class="stat"><el-icon><ChatDotSquare /></el-icon> {{ item.commentCount || 0 }}</span>
              <span class="stat" :class="{ bookmarked: item.isBookmarked }" @click.stop="toggleBookmark(item)"><el-icon><Collection /></el-icon></span>
            </div>
          </div>
        </article>
      </template>
      <template v-else>
        <div v-for="i in 6" :key="i" class="card skeleton">
          <div class="skeleton-cover"></div>
          <div class="card-body"><div class="skeleton-line w80"></div><div class="skeleton-line w60"></div><div class="skeleton-line w40"></div></div>
        </div>
      </template>
    </div>

    <div class="pagination" v-if="total > pageSize">
      <el-pagination background layout="prev, pager, next" :total="total" :page-size="pageSize" :current-page="page" @current-change="handlePageChange" />
    </div>

    <!-- 浮动按钮 -->
    <el-tooltip content="AI 写作" placement="left">
      <button class="fab" @click="openAi">✍️</button>
    </el-tooltip>

    <!-- 左下角管理员联系邮箱 -->
    <div v-if="contactEmail" class="contact-badge">
      📧 联系管理员：<a :href="`mailto:${contactEmail}`">{{ contactEmail }}</a>
    </div>

    <!-- AI 写作弹窗 -->
    <AiWritingPanel v-model="showAiPanel" />

    <EmptyState v-if="!loading && articles.length === 0" icon="📭" text="还没有文章，去发布第一篇吧">
      <el-button type="primary" @click="$router.push('/create')">立即创作</el-button>
    </EmptyState>
  </div>
</template>

<script>
import http from '@/utils/http'
import { ElMessage } from 'element-plus'
import { View, Pointer, ChatDotSquare, Collection } from '@element-plus/icons-vue'
import AiWritingPanel from '@/components/AiWritingPanel.vue'
import EmptyState from '@/components/EmptyState.vue'

const GRADS = [
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
  'linear-gradient(135deg, #fccb90 0%, #d57eeb 100%)',
  'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)',
]

export default {
  name: 'FeedView',
  components: { View, Pointer, ChatDotSquare, Collection, AiWritingPanel, EmptyState },
  data() {
    return {
      activeTab: 'hot', articles: [], total: 0, page: 1, pageSize: 9, loading: false,
      showAiPanel: false, gradients: GRADS, keyword: '', contactEmail: '',
      tabs: [
        { label: '推荐', value: 'hot', icon: '🔥' },
        { label: '关注', value: 'following', icon: '👥' },
        { label: '最新', value: 'latest', icon: '🆕' },
      ]
    }
  },
  mounted() {
    const kw = this.$route.query.kw
    if (kw) { this.keyword = String(kw); this.search() } else { this.loadFeed() }
    this.fetchContactEmail()
  },
  watch: {
    '$route.query.kw'(val) {
      if (val) { this.keyword = String(val); this.search() } else if (this.keyword) { this.keyword = ''; this.loadFeed() }
    }
  },
  methods: {
    async fetchContactEmail() {
      try {
        const r = await http.get('/site/contact-email')
        if (r.data.success) this.contactEmail = r.data.data.contactEmail || ''
      } catch (e) {}
    },
    async loadFeed() {
      this.loading = true
      try {
        let url = this.activeTab === 'hot' ? '/article/feed/hot' : this.activeTab === 'following' ? '/article/feed/following' : '/article/list'
        const r = await http.get(url, { params: { page: this.page, pageSize: this.pageSize } })
        if (r.data.success) { this.articles = r.data.data.data; this.total = r.data.data.total }
      } catch (e) {} finally { this.loading = false }
    },
    async search() {
      this.loading = true
      try {
        const r = await http.get('/article/search', { params: { keyword: this.keyword, page: this.page, pageSize: this.pageSize } })
        if (r.data.success) { this.articles = r.data.data.data; this.total = r.data.data.total }
      } catch (e) {} finally { this.loading = false }
    },
    handleTabChange(tab) {
      if (tab === 'following' && !sessionStorage.getItem('token')) {
        ElMessage.warning('请先登录后查看关注流')
        this.$router.push({ path: '/login', query: { redirect: this.$route.fullPath } })
        return
      }
      this.page = 1; this.activeTab = tab; this.keyword = ''; this.loadFeed()
    },
    openAi() {
      if (!sessionStorage.getItem('token')) {
        ElMessage.warning('请先登录后使用 AI 助手')
        this.$router.push({ path: '/login', query: { redirect: this.$route.fullPath } })
        return
      }
      this.showAiPanel = true
    },
    requireLogin() {
      if (sessionStorage.getItem('token')) return true
      ElMessage.warning('请先登录')
      this.$router.push({ path: '/login', query: { redirect: this.$route.fullPath } })
      return false
    },
    handlePageChange(p) { this.page = p; this.keyword ? this.search() : this.loadFeed() },
    async toggleLike(item) {
      if (!this.requireLogin()) return
      try {
        const method = item.isLiked ? 'delete' : 'post'
        const r = await http({ method, url: `/social/like/${item.id}` })
        if (r.data.success) {
          item.isLiked = !item.isLiked
          item.likeCount = Math.max(0, (item.likeCount || 0) + (item.isLiked ? 1 : -1))
          ElMessage.success(item.isLiked ? '已点赞' : '已取消点赞')
        }
      } catch (e) {}
    },
    async toggleBookmark(item) {
      if (!this.requireLogin()) return
      try {
        const method = item.isBookmarked ? 'delete' : 'post'
        const r = await http({ method, url: `/social/bookmark/${item.id}` })
        if (r.data.success) {
          item.isBookmarked = !item.isBookmarked
          ElMessage.success(item.isBookmarked ? '已收藏' : '已取消收藏')
        }
      } catch (e) {}
    },
    readingTime(item) { return Math.max(1, Math.ceil((item.content || '').length / 500)) },
    formatDate(d) { if (!d) return ''; const dt = new Date(d); return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}` }
  }
}
</script>

<style scoped>
.feed-container { max-width: 960px; margin: 0 auto; padding: 20px; }
.feed-tabs { display: flex; gap: 4px; margin-bottom: 24px; }
.tab-btn { padding: 8px 20px; border: none; border-radius: 20px; background: var(--card-bg); color: var(--text-secondary); cursor: pointer; font-size: 14px; transition: all 0.3s; }
.tab-btn.active { background: var(--primary); color: #fff; }
.tab-btn:hover:not(.active) { background: var(--border); }
.feed-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; min-height: 400px; }
.card { border-radius: 14px; overflow: hidden; background: var(--card-bg); box-shadow: var(--shadow); cursor: pointer; transition: transform 0.25s, box-shadow 0.25s; }
.card:hover { transform: translateY(-4px); box-shadow: var(--hover-shadow); }
.card-cover { height: 120px; display: flex; align-items: flex-end; justify-content: space-between; padding: 12px 14px; color: #fff; font-size: 12px; position: relative; overflow: hidden; }
.cover-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.card-category { background: rgba(255,255,255,0.25); backdrop-filter: blur(4px); padding: 2px 10px; border-radius: 10px; }
.card-time { background: rgba(0,0,0,0.2); backdrop-filter: blur(4px); padding: 2px 10px; border-radius: 10px; }
.card-body { padding: 14px; }
.card-title { font-size: 15px; font-weight: 600; margin-bottom: 10px; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; color: var(--text); }
.ai-gen-mini { vertical-align: middle; margin-left: 4px; }
.card-meta { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--text-secondary); margin-bottom: 8px; }
.dot { margin: 0 2px; }
.card-excerpt { font-size: 13px; color: var(--text-secondary); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-bottom: 10px; }
.card-footer { display: flex; gap: 16px; font-size: 11px; color: var(--text-secondary); border-top: 1px solid var(--border); padding-top: 10px; }
.stat { display: flex; align-items: center; gap: 3px; cursor: pointer; }
.stat.liked { color: #e74c3c; }
.stat.bookmarked { color: #e6a23c; }
.fab { position: fixed; bottom: 30px; right: 30px; width: 52px; height: 52px; border-radius: 50%; border: none; font-size: 22px; cursor: pointer; background: linear-gradient(135deg, #667eea, #764ba2); box-shadow: 0 4px 16px rgba(102,126,234,0.4); transition: transform 0.3s; z-index: 50; }
.fab:hover { transform: scale(1.1); }
.contact-badge { position: fixed; left: 20px; bottom: 20px; z-index: 40; padding: 8px 14px; border-radius: 18px; background: var(--card-bg); border: 1px solid var(--border); box-shadow: var(--shadow); font-size: 12px; color: var(--text-secondary); }
.contact-badge a { color: var(--primary); text-decoration: none; }
.contact-badge a:hover { text-decoration: underline; }
.empty { text-align: center; padding: 80px 0; color: var(--text-secondary); }
.empty-icon { font-size: 48px; margin-bottom: 12px; }
.pagination { display: flex; justify-content: center; margin-top: 24px; }

.skeleton .skeleton-cover { height: 120px; background: linear-gradient(90deg, var(--border) 25%, transparent 50%, var(--border) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; }
.skeleton-line { height: 12px; margin: 8px 0; border-radius: 4px; background: linear-gradient(90deg, var(--border) 25%, transparent 50%, var(--border) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; }
.skeleton-line.w80 { width: 80%; } .skeleton-line.w60 { width: 60%; } .skeleton-line.w40 { width: 40%; }
@keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }

@media (max-width: 1100px) { .feed-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 768px) {
  .feed-grid { grid-template-columns: 1fr; gap: 14px; padding: 0 6px; }
  .fab { right: 16px; bottom: 16px; width: 46px; height: 46px; font-size: 18px; }
  .contact-badge { left: 12px; bottom: 12px; font-size: 11px; padding: 6px 10px; max-width: calc(100vw - 24px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .card-cover { height: 96px; }
}

/* 首屏氛围条 */
.hero { margin: 20px 0 8px; padding: 26px 22px; border-radius: 14px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #fff; }
.hero-inner { text-align: left; }
.hero-title { font-size: 22px; font-weight: 700; letter-spacing: 1px; }
.hero-sub { font-size: 13px; opacity: 0.85; margin-top: 6px; }
@media (max-width: 768px) {
  .hero { margin: 12px 4px 4px; padding: 18px 16px; }
  .hero-title { font-size: 19px; }
}
</style>
