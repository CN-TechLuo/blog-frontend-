<template>
  <div class="article-detail-container">
    <el-button type="text" @click="$router.push('/')">&lt; 返回列表</el-button>

    <div v-if="loading" class="loading">加载中...</div>

    <div v-else-if="article">
      <h1>{{ article.title }}</h1>
      <div class="meta">
        <span>作者：{{ article.authorName || '匿名' }}</span>
        <span>发布时间：{{ formatDate(article.createTime) }}</span>
        <span>阅读量：{{ article.viewCount }}</span>
      </div>
      <div class="content" v-html="article.content"></div>

      <div class="actions" v-if="isAuthor">
        <el-button type="primary" @click="$router.push(`/edit/${article.id}`)">编辑</el-button>
        <el-button type="danger" @click="deleteArticle">删除</el-button>
      </div>

      <!-- 评论区 -->
      <div class="comment-section">
        <h3>评论 ({{ commentTotal }})</h3>

        <div class="comment-input" v-if="currentUserId">
          <el-input
            v-model="commentText"
            type="textarea"
            :rows="3"
            placeholder="写下你的评论..."
            maxlength="500"
            show-word-limit
          />
          <el-button type="primary" size="small" @click="postComment" :loading="posting" style="margin-top: 8px">
            发表评论
          </el-button>
        </div>
        <div class="comment-login-hint" v-else>
          <el-link type="primary" @click="$router.push('/login')">登录</el-link> 后即可评论
        </div>

        <div v-if="comments.length > 0" class="comment-list">
          <div v-for="comment in comments" :key="comment.id" class="comment-item">
            <div class="comment-header">
              <span class="comment-user">{{ comment.username }}</span>
              <span class="comment-time">{{ formatDate(comment.createTime) }}</span>
              <el-button
                v-if="comment.userId === currentUserId"
                type="danger"
                size="small"
                text
                @click="deleteComment(comment.id)"
              >删除</el-button>
            </div>
            <div class="comment-body">{{ comment.content }}</div>
          </div>
        </div>
        <div v-else-if="!loading" class="comment-empty">暂无评论，来说两句吧</div>

        <div class="comment-pagination" v-if="commentTotal > pageSize">
          <el-pagination
            background
            layout="prev, pager, next"
            :total="commentTotal"
            :page-size="pageSize"
            :current-page="commentPage"
            @current-change="handleCommentPageChange"
          />
        </div>
      </div>
    </div>

    <div v-else>文章不存在</div>
  </div>
</template>

<script>
import axios from 'axios'
import { ElMessage } from 'element-plus'

export default {
  name: 'ArticleDetail',
  data() {
    return {
      article: null,
      loading: false,
      currentUserId: null,
      comments: [],
      commentTotal: 0,
      commentPage: 1,
      pageSize: 10,
      commentText: '',
      posting: false
    }
  },
  computed: {
    isAuthor() {
      return this.article && this.currentUserId === this.article.userId
    }
  },
  mounted() {
    this.fetchArticle()
    this.getCurrentUser()
  },
  methods: {
    async fetchArticle() {
      const id = this.$route.params.id
      this.loading = true
      try {
        const token = localStorage.getItem('token')
        const response = await axios.get(`/api/article/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (response.data.success) {
          this.article = response.data.data
          this.fetchComments()
        } else {
          ElMessage.error(response.data.message || '获取文章失败')
        }
      } catch (error) {
        console.error('获取文章详情失败', error)
        ElMessage.error('加载文章失败')
      } finally {
        this.loading = false
      }
    },
    async fetchComments() {
      const id = this.$route.params.id
      try {
        const response = await axios.get(`/api/article/${id}/comments`, {
          params: { page: this.commentPage, pageSize: this.pageSize }
        })
        if (response.data.success) {
          this.comments = response.data.data.data
          this.commentTotal = response.data.data.total
        }
      } catch (error) {
        console.error('获取评论失败', error)
      }
    },
    getCurrentUser() {
      const userId = localStorage.getItem('userId')
      if (userId) {
        this.currentUserId = parseInt(userId)
      }
    },
    async postComment() {
      if (!this.commentText.trim()) {
        ElMessage.warning('评论内容不能为空')
        return
      }
      this.posting = true
      try {
        const token = localStorage.getItem('token')
        const id = this.$route.params.id
        const response = await axios.post(`/api/article/${id}/comments`,
          { content: this.commentText },
          { headers: { Authorization: `Bearer ${token}` } }
        )
        if (response.data.success) {
          ElMessage.success('评论成功')
          this.commentText = ''
          this.commentPage = 1
          this.fetchComments()
        } else {
          ElMessage.error(response.data.message || '评论失败')
        }
      } catch (error) {
        console.error('评论失败', error)
        ElMessage.error('评论失败')
      } finally {
        this.posting = false
      }
    },
    async deleteComment(commentId) {
      try {
        const token = localStorage.getItem('token')
        const response = await axios.delete(`/api/comment/${commentId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (response.data.success) {
          ElMessage.success('删除成功')
          this.fetchComments()
        } else {
          ElMessage.error(response.data.message || '删除失败')
        }
      } catch (error) {
        console.error('删除评论失败', error)
        ElMessage.error('删除失败')
      }
    },
    handleCommentPageChange(page) {
      this.commentPage = page
      this.fetchComments()
    },
    formatDate(dateStr) {
      if (!dateStr) return ''
      const date = new Date(dateStr)
      return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')} ${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}`
    },
    async deleteArticle() {
      if (!confirm('确定删除这篇文章吗？')) return
      try {
        const token = localStorage.getItem('token')
        const response = await axios.delete(`/api/article/${this.article.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (response.data.success) {
          ElMessage.success(response.data.message || '删除成功')
          this.$router.push('/')
        } else {
          ElMessage.error(response.data.message || '删除失败')
        }
      } catch (error) {
        console.error('删除失败', error)
        ElMessage.error('删除失败')
      }
    }
  }
}
</script>

<style scoped>
.article-detail-container {
  max-width: 800px;
  margin: 50px auto;
  padding: 20px;
}
.meta {
  color: #888;
  font-size: 14px;
  margin: 20px 0;
}
.content {
  line-height: 1.8;
  font-size: 16px;
  margin: 30px 0;
}
.actions {
  margin: 40px 0;
}
.loading {
  text-align: center;
  padding: 50px;
}

.comment-section {
  margin-top: 50px;
  padding-top: 30px;
  border-top: 1px solid #eee;
}
.comment-section h3 {
  margin-bottom: 20px;
}
.comment-input {
  margin-bottom: 20px;
}
.comment-login-hint {
  color: #888;
  margin-bottom: 20px;
}
.comment-list {
  margin-top: 20px;
}
.comment-item {
  padding: 15px 0;
  border-bottom: 1px solid #f0f0f0;
}
.comment-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}
.comment-user {
  font-weight: bold;
  color: #333;
}
.comment-time {
  color: #999;
  font-size: 12px;
}
.comment-body {
  color: #555;
  line-height: 1.6;
}
.comment-empty {
  color: #999;
  text-align: center;
  padding: 30px;
}
.comment-pagination {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}
</style>
