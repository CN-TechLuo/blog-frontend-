<template>
  <div class="article-list-container">
    <h2>博客列表</h2>
    <div class="toolbar">
      <div class="left">
        <el-input v-model="keyword" placeholder="搜索文章标题..." style="width: 260px" clearable @keyup.enter="search" @clear="fetchArticles">
          <template #append>
            <el-button @click="search">搜索</el-button>
          </template>
        </el-input>
      </div>
      <div class="right">
        <el-button type="primary" @click="$router.push('/create')">发布新文章</el-button>
        <el-button @click="$router.push('/user')">个人中心</el-button>
        <el-button @click="$router.push('/feedback')">帮助反馈</el-button>
        <el-button @click="logout">退出登录</el-button>
      </div>
    </div>

    <el-table :data="articles" stripe style="width: 100%">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="title" label="标题">
        <template #default="{ row }">
          <el-link type="primary" @click="$router.push(`/article/${row.id}`)">{{ row.title }}</el-link>
        </template>
      </el-table-column>
      <el-table-column prop="authorName" label="作者" width="120" />
      <el-table-column prop="createTime" label="发布时间" width="180" />
      <el-table-column prop="viewCount" label="阅读量" width="100" />
      <el-table-column label="操作" width="150">
        <template #default="{ row }">
          <el-button size="small" @click="$router.push(`/edit/${row.id}`)">编辑</el-button>
          <el-button size="small" type="danger" @click="deleteArticle(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination">
      <el-pagination
        background
        layout="prev, pager, next"
        :total="total"
        :page-size="pageSize"
        :current-page="currentPage"
        @current-change="handlePageChange"
      />
    </div>
  </div>
</template>

<script>
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'

export default {
  name: 'ArticleList',
  data() {
    return {
      articles: [],
      total: 0,
      currentPage: 1,
      pageSize: 10,
      keyword: ''
    }
  },
  mounted() {
    this.fetchArticles()
  },
  methods: {
    async fetchArticles() {
      try {
        const token = localStorage.getItem('token')
        if (!token) {
          this.$router.push('/login')
          return
        }
        const response = await axios.get(`/api/article/list?page=${this.currentPage}&pageSize=${this.pageSize}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (response.data.success) {
          const pageResp = response.data.data
          this.articles = pageResp.data
          this.total = pageResp.total
        } else {
          ElMessage.error(response.data.message)
        }
      } catch (error) {
        console.error('获取文章列表失败', error)
        ElMessage.error('加载失败，请稍后重试')
      }
    },
    async search() {
      if (!this.keyword.trim()) {
        this.fetchArticles()
        return
      }
      try {
        const token = localStorage.getItem('token')
        const response = await axios.get('/api/article/search', {
          params: { keyword: this.keyword, page: this.currentPage, pageSize: this.pageSize },
          headers: { Authorization: `Bearer ${token}` }
        })
        if (response.data.success) {
          const pageResp = response.data.data
          this.articles = pageResp.data
          this.total = pageResp.total
        }
      } catch (error) {
        console.error('搜索失败', error)
        ElMessage.error('搜索失败')
      }
    },
    deleteArticle(id) {
      ElMessageBox.confirm('确定要删除这篇文章吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(async () => {
        try {
          const token = localStorage.getItem('token')
          const response = await axios.delete(`/api/article/${id}`, {
            headers: { Authorization: `Bearer ${token}` }
          })
          if (response.data.success) {
            ElMessage.success(response.data.message || '删除成功')
            this.fetchArticles()
          } else {
            ElMessage.error(response.data.message || '删除失败')
          }
        } catch (error) {
          console.error('删除失败', error)
          ElMessage.error('删除失败，请稍后重试')
        }
      }).catch(() => {})
    },
    handlePageChange(page) {
      this.currentPage = page
      if (this.keyword.trim()) {
        this.search()
      } else {
        this.fetchArticles()
      }
    },
    logout() {
      localStorage.removeItem('token')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('username')
      localStorage.removeItem('userId')
      this.$router.push('/login')
      ElMessage.success('已退出登录')
    }
  }
}
</script>

<style scoped>
.article-list-container {
  width: 1000px;
  margin: 50px auto;
}
.toolbar {
  margin-bottom: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.left { display: flex; gap: 10px; }
.right { display: flex; gap: 10px; }
.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}
</style>
