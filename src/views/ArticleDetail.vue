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
      <div class="content">{{ article.content }}</div>

      <!-- 编辑和删除按钮（仅当当前用户是作者时显示） -->
      <div class="actions" v-if="isAuthor">
        <el-button type="primary" @click="$router.push(`/edit/${article.id}`)">编辑</el-button>
        <el-button type="danger" @click="deleteArticle">删除</el-button>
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
      currentUserId: null
    }
  },
  computed: {
    // 判断当前登录用户是否为文章作者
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
        // 后端返回: { success, message, data: { id, title, content, userId, ... } }
        if (response.data.success) {
          this.article = response.data.data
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
    getCurrentUser() {
      // 从 localStorage 中获取当前用户 ID（登录时需存储 userId）
      const userId = localStorage.getItem('userId')
      if (userId) {
        this.currentUserId = parseInt(userId)
      }
    },
    formatDate(dateStr) {
      if (!dateStr) return ''
      const date = new Date(dateStr)
      return `${date.getFullYear()}-${date.getMonth()+1}-${date.getDate()} ${date.getHours()}:${date.getMinutes()}`
    },
    async deleteArticle() {
      if (!confirm('确定删除这篇文章吗？')) return
      try {
        const token = localStorage.getItem('token')
        const response = await axios.delete(`/api/article/${this.article.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        // 后端返回: { success: true/false, message: "...", data: null }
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
  margin-top: 40px;
}
.loading {
  text-align: center;
  padding: 50px;
}
</style>