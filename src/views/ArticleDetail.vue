<template>
  <div class="article-detail-container">
    <div class="reading-progress" :style="{ width: progress + '%' }"></div>
    <el-button text @click="$router.push('/')">&lt; 返回</el-button>

    <div v-if="loading" class="skeleton-loading">
      <div class="skeleton-line w80"></div><div class="skeleton-line w60"></div>
      <div class="skeleton-line w100"></div><div class="skeleton-line w100"></div><div class="skeleton-line w40"></div>
    </div>

    <div v-else-if="article">
      <h1 class="article-title">
        {{ article.title }}
        <el-tag v-if="article.aiGenerated" type="warning" size="small" effect="dark" class="ai-gen-tag">🤖 AI 生成</el-tag>
      </h1>
      <div class="meta-bar">
        <div class="author-info">
          <el-avatar :size="36" :src="article.authorAvatar" :style="{ background: article.authorAvatar ? 'transparent' : '#e8e8e8' }">
            {{ article.authorAvatar ? '' : (article.authorName || '匿').charAt(0) }}
          </el-avatar>
          <div>
            <div class="author-name">{{ article.authorName || '匿名' }}</div>
            <div class="publish-info">{{ formatDate(article.createTime) }} · {{ readingTime }} 分钟 · {{ article.viewCount || 0 }} 阅读</div>
          </div>
        </div>
        <div class="meta-actions">
          <el-button size="small" :type="isFollowing ? '' : 'primary'" @click="toggleFollow" :loading="followLoading">{{ isFollowing ? '已关注' : '+ 关注' }}</el-button>
          <el-button size="small" circle @click="shareArticle"><el-icon><Share /></el-icon></el-button>
        </div>
      </div>

      <img v-if="article.coverUrl" :src="article.coverUrl" class="cover-image" />

      <div v-if="article.aiSummary" class="ai-summary">
        <span class="ai-badge">🤖 AI 摘要</span>
        <p>{{ article.aiSummary }}</p>
      </div>

      <div class="content" v-html="sanitizedContent"></div>

      <div class="interaction-bar">
        <button :class="['btn-interact', { active: article.isLiked }]" @click="toggleLike">👍 {{ article.likeCount || 0 }} 赞</button>
        <button :class="['btn-interact', { active: article.isBookmarked }]" @click="toggleBookmark">⭐ 收藏</button>
        <button class="btn-interact" @click="focusComment">💬 {{ article.commentCount || 0 }} 评论</button>
        <button class="btn-interact" @click="shareArticle">🔗 分享</button>
        <button class="btn-interact" @click="openReport('article', article.id)">🚩 举报</button>
      </div>

      <div class="actions" v-if="isAuthor">
        <el-button type="primary" @click="$router.push(`/edit/${article.id}`)">编辑</el-button>
        <el-button type="danger" @click="deleteArticle">删除</el-button>
      </div>

      <div class="comment-section" ref="commentSection">
        <h3>评论 ({{ commentTotal }})</h3>
        <div class="comment-input" v-if="currentUserId">
          <el-input v-model="commentText" type="textarea" :rows="3" placeholder="写下你的评论..." maxlength="500" show-word-limit ref="commentInputRef" />
          <el-button type="primary" size="small" @click="postComment" :loading="posting" style="margin-top:8px">发表评论</el-button>
        </div>
        <div class="comment-login-hint" v-else><el-link type="primary" @click="$router.push('/login')">登录</el-link> 后即可评论</div>

        <div class="comment-list">
          <div v-for="c in comments" :key="c.id" class="comment-item">
            <el-avatar :size="28" :style="{ background: commentAvatar(c.userId) }">{{ (c.username||'匿').charAt(0) }}</el-avatar>
            <div class="comment-body-wrap">
              <div class="comment-header"><span class="comment-user">{{ c.username }}</span><span class="comment-time">{{ formatDate(c.createTime) }}</span>
                <el-button v-if="c.userId === currentUserId" type="danger" size="small" text @click="deleteComment(c.id)">删除</el-button>
                <el-button v-if="c.userId !== currentUserId" type="info" size="small" text @click="openReport('comment', c.id)">举报</el-button>
              </div>
              <div class="comment-body">{{ c.content }}</div>
            </div>
          </div>
        </div>
        <div v-if="!loading && comments.length===0" class="comment-empty">暂无评论，来说两句吧</div>
        <div class="comment-pagination" v-if="commentTotal > pageSize">
          <el-pagination background layout="prev, pager, next" :total="commentTotal" :page-size="pageSize" :current-page="commentPage" @current-change="handleCommentPageChange" />
        </div>
      </div>
    </div>
    <div v-else class="empty">文章不存在</div>

    <el-dialog v-model="reportDialog" title="举报" width="420px" append-to-body>
      <el-form label-width="80px">
        <el-form-item label="举报原因">
          <el-select v-model="reportReason" placeholder="请选择举报原因" style="width:100%">
            <el-option v-for="r in reportReasons" :key="r" :label="r" :value="r" />
          </el-select>
        </el-form-item>
        <el-form-item label="补充说明">
          <el-input v-model="reportDetail" type="textarea" :rows="3" maxlength="500" show-word-limit
            placeholder="请描述违规内容（选填）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reportDialog = false">取消</el-button>
        <el-button type="primary" :loading="reporting" @click="submitReport">提交举报</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import DOMPurify from 'dompurify'
import http from '@/utils/http'
import { ElMessage } from 'element-plus'
import { Share } from '@element-plus/icons-vue'

const COLORS = ['#409EFF','#67C23A','#E6A23C','#F56C6C','#909399','#00A8FF','#9C27B0','#FF6B35']

export default {
  name: 'ArticleDetail',
  components: { Share },
  data() {
    return { article: null, loading: false, currentUserId: null, progress: 0,
      comments: [], commentTotal: 0, commentPage: 1, pageSize: 10, commentText: '', posting: false,
      isFollowing: false, followLoading: false,
      reportDialog: false, reportTargetType: '', reportTargetId: null,
      reportReason: '', reportDetail: '', reporting: false,
      reportReasons: ['违法违规', '色情低俗', '垃圾广告', '人身攻击', '侵权', '其他'] }
  },
  computed: {
    isAuthor() { return this.article && this.currentUserId === this.article.userId },
    sanitizedContent() { return this.article ? DOMPurify.sanitize(this.article.content) : '' },
    readingTime() { return this.article ? Math.max(1, Math.ceil((this.article.content||'').length / 500)) : 0 }
  },
  mounted() {
    this.fetchArticle(); this.loadCurrentUser()
    window.addEventListener('scroll', this.handleScroll)
  },
  beforeUnmount() { window.removeEventListener('scroll', this.handleScroll) },
  methods: {
    async fetchArticle() {
      this.loading = true
      try {
        const r = await http.get(`/article/${this.$route.params.id}`)
        if (r.data.success) { this.article = r.data.data; this.fetchComments() }
        else ElMessage.error(r.data.message || '获取文章失败')
      } catch (e) { ElMessage.error('加载文章失败') } finally { this.loading = false }
    },
    async fetchComments() {
      try {
        const r = await http.get(`/article/${this.$route.params.id}/comments`, { params: { page: this.commentPage, pageSize: this.pageSize } })
        if (r.data.success) { this.comments = r.data.data.data; this.commentTotal = r.data.data.total }
      } catch (e) {}
    },
    async loadCurrentUser() {
      if (!sessionStorage.getItem('token')) { this.currentUserId = null; return }
      try { const r = await http.get('/user/me'); if (r.data.success) this.currentUserId = r.data.data.id } catch (e) {}
    },
    requireLogin() {
      if (sessionStorage.getItem('token')) return true
      ElMessage.warning('请先登录')
      this.$router.push({ path: '/login', query: { redirect: this.$route.fullPath } })
      return false
    },
    handleScroll() {
      const h = document.documentElement.scrollHeight - window.innerHeight
      this.progress = h > 0 ? (window.scrollY / h) * 100 : 0
    },
    async toggleLike() {
      if (!this.requireLogin()) return
      try {
        const method = this.article.isLiked ? 'delete' : 'post'
        const r = await http({ method, url: `/social/like/${this.article.id}` })
        if (r.data.success) {
          this.article.isLiked = !this.article.isLiked
          this.article.likeCount = Math.max(0, (this.article.likeCount || 0) + (this.article.isLiked ? 1 : -1))
          ElMessage.success(this.article.isLiked ? '已点赞' : '已取消点赞')
        }
      } catch (e) {}
    },
    async toggleBookmark() {
      if (!this.requireLogin()) return
      try {
        const method = this.article.isBookmarked ? 'delete' : 'post'
        const r = await http({ method, url: `/social/bookmark/${this.article.id}` })
        if (r.data.success) {
          this.article.isBookmarked = !this.article.isBookmarked
          ElMessage.success(this.article.isBookmarked ? '已收藏' : '已取消收藏')
        }
      } catch (e) {}
    },
    async toggleFollow() {
      if (!this.requireLogin()) return
      if (!this.article) return; this.followLoading = true
      try {
        const method = this.isFollowing ? 'delete' : 'post'
        const r = await http({ method, url: `/social/follow/${this.article.userId}` })
        if (r.data.success) { this.isFollowing = !this.isFollowing; ElMessage.success(this.isFollowing ? '已关注' : '已取消') }
      } catch (e) {} finally { this.followLoading = false }
    },
    focusComment() { this.$refs.commentInputRef?.focus() },
    shareArticle() {
      const url = window.location.href
      if (navigator.clipboard) { navigator.clipboard.writeText(url); ElMessage.success('链接已复制') }
      else ElMessage.info(url)
    },
    async postComment() {
      if (!this.requireLogin()) return
      if (!this.commentText.trim()) return ElMessage.warning('评论内容不能为空')
      this.posting = true
      try {
        const r = await http.post(`/article/${this.$route.params.id}/comments`, { content: this.commentText })
        if (r.data.success) { this.commentText = ''; this.commentPage = 1; this.fetchComments(); ElMessage.success('评论成功') }
        else ElMessage.error(r.data.message || '评论失败')
      } catch (e) { ElMessage.error('评论失败') } finally { this.posting = false }
    },
    async deleteComment(id) {
      try { const r = await http.delete(`/comment/${id}`); if (r.data.success) { this.fetchComments(); ElMessage.success('已删除') } else ElMessage.error(r.data.message) } catch (e) { ElMessage.error('删除失败') }
    },
    openReport(type, id) {
      if (!this.requireLogin()) return
      this.reportTargetType = type
      this.reportTargetId = id
      this.reportReason = ''
      this.reportDetail = ''
      this.reportDialog = true
    },
    async submitReport() {
      if (!this.reportReason) { ElMessage.warning('请选择举报原因'); return }
      this.reporting = true
      try {
        const r = await http.post('/report', {
          targetType: this.reportTargetType,
          targetId: this.reportTargetId,
          reason: this.reportReason,
          detail: this.reportDetail
        })
        if (r.data.success) {
          ElMessage.success(r.data.message || '举报已提交')
          this.reportDialog = false
        } else {
          ElMessage.error(r.data.message || '举报失败')
        }
      } catch (e) {
        ElMessage.error(e.response?.data?.message || '举报失败')
      } finally {
        this.reporting = false
      }
    },
    handleCommentPageChange(p) { this.commentPage = p; this.fetchComments() },
    async deleteArticle() {
      if (!confirm('确定删除这篇文章吗？')) return
      try { const r = await http.delete(`/article/${this.article.id}`); if (r.data.success) { ElMessage.success('已删除'); this.$router.push('/') } } catch (e) { ElMessage.error('删除失败') }
    },
    commentAvatar(id) { return COLORS[(id||0) % COLORS.length] },
    formatDate(d) { if (!d) return ''; const dt = new Date(d); return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}` }
  }
}
</script>

<style scoped>
.article-detail-container { max-width: 780px; margin: 0 auto; padding: 80px 20px 60px; position: relative; }
.reading-progress { position: fixed; top: 0; left: 0; height: 3px; background: linear-gradient(90deg, #667eea, #764ba2); z-index: 200; transition: width 0.1s; }
.article-title { font-size: 28px; font-weight: 700; line-height: 1.4; margin: 20px 0 16px; color: var(--text); }
.ai-gen-tag { vertical-align: middle; margin-left: 8px; }
.meta-bar { display: flex; align-items: center; justify-content: space-between; padding: 16px 0; border-bottom: 1px solid var(--border); margin-bottom: 20px; }
.author-info { display: flex; align-items: center; gap: 10px; }
.author-name { font-weight: 600; font-size: 14px; color: var(--text); }
.publish-info { font-size: 11px; color: var(--text-secondary); margin-top: 2px; }
.meta-actions { display: flex; gap: 8px; }
.content { line-height: 1.9; font-size: 16px; color: var(--text); margin: 24px 0; } .content :deep(p) { margin: 0 0 1em; } .content :deep(h2), .content :deep(h3) { margin: 1.2em 0 0.6em; line-height: 1.5; }
.content :deep(img) { max-width: 100%; border-radius: 10px; }
.content :deep(pre) { background: var(--border); padding: 14px; border-radius: 8px; overflow-x: auto; }
.content :deep(blockquote) { border-left: 3px solid var(--primary); padding-left: 14px; color: var(--text-secondary); margin: 12px 0; }
.interaction-bar { display: flex; justify-content: center; gap: 20px; padding: 20px 0; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); margin: 30px 0; }
.btn-interact { background: none; border: 1px solid var(--border); border-radius: 20px; padding: 8px 18px; font-size: 13px; cursor: pointer; color: var(--text-secondary); transition: all 0.2s; }
.btn-interact:hover { border-color: var(--primary); color: var(--primary); }
.btn-interact.active { background: var(--primary); color: #fff; border-color: var(--primary); }
.ai-summary { background: var(--border); border-left: 4px solid var(--primary); padding: 12px 16px; margin: 16px 0; border-radius: 4px; }
.ai-badge { font-size: 12px; color: var(--primary); font-weight: bold; }
.ai-summary p { margin: 6px 0 0; color: var(--text-secondary); font-size: 14px; line-height: 1.6; }
.actions { margin: 30px 0; }

.comment-section { margin-top: 40px; }
.comment-section h3 { margin-bottom: 16px; color: var(--text); }
.comment-input { margin-bottom: 20px; }
.comment-item { display: flex; gap: 10px; padding: 14px 0; border-bottom: 1px solid var(--border); }
.comment-body-wrap { flex: 1; }
.comment-header { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.comment-user { font-weight: 600; font-size: 13px; color: var(--text); }
.comment-time { font-size: 11px; color: var(--text-secondary); }
.comment-body { font-size: 14px; color: var(--text); line-height: 1.6; }
.comment-empty { text-align: center; color: var(--text-secondary); padding: 30px; }
.comment-pagination { display: flex; justify-content: center; margin-top: 16px; }

.skeleton-loading { padding: 20px 0; }
.skeleton-line { height: 14px; margin: 10px 0; border-radius: 6px; background: linear-gradient(90deg, var(--border) 25%, transparent 50%, var(--border) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; }
.skeleton-line.w80 { width: 80%; } .skeleton-line.w60 { width: 60%; } .skeleton-line.w100 { width: 100%; } .skeleton-line.w40 { width: 40%; }
@keyframes shimmer { 0% { background-position: -200% 0 } 100% { background-position: 200% 0 } }
.empty { text-align: center; padding: 60px; color: var(--text-secondary); }
@media (max-width: 768px) {
  .article-detail-container { padding: 60px 14px 40px; }
  .article-title { font-size: 22px; }
  .content { font-size: 15px; margin: 18px 0; }
  .interaction-bar { gap: 10px; flex-wrap: wrap; }
  .btn-interact { padding: 6px 14px; }
  .meta-bar { flex-direction: column; align-items: flex-start; gap: 12px; }
}
</style>
