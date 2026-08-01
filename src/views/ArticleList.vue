<template>
  <div class="article-list-container">
    <h2>博客列表</h2>
    <!-- 发布文章按钮 -->
    <div class="toolbar">
      <el-button type="primary" @click="$router.push('/create')">发布新文章</el-button>
      <el-button @click="logout">退出登录</el-button>
    </div>

    <!-- 文章列表表格 -->
    <el-table :data="articles" stripe style="width: 100%">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="title" label="标题">
        <template #default="{ row }">
          <el-link type="primary" @click="$router.push(`/article/${row.id}`)">{{ row.title }}</el-link>
        </template>
      </el-table-column>
      <el-table-column prop="createTime" label="发布时间" width="180" />
      <el-table-column prop="viewCount" label="阅读量" width="100" />
      <el-table-column label="操作" width="150">
        <template #default="{ row }">
          <el-button size="small" @click="$router.push(`/edit/${row.id}`)">编辑</el-button>
          <el-button size="small" type="danger" @click="deleteArticle(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页组件 -->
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
      articles: [],        // 文章列表数据
      total: 0,            // 总记录数
      currentPage: 1,      // 当前页码
      pageSize: 10         // 每页大小
    }
  },
  mounted() {
    this.fetchArticles()   // 页面加载时获取数据
  },
  methods: {
    // 获取文章列表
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
        // 后端返回: { success, message, data: { success, message, data: [...], total, pageSize, page } }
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
    // 删除文章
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
          // 后端返回: { success: true/false, message: "...", data: null }
          if (response.data.success) {
            ElMessage.success(response.data.message || '删除成功')
            this.fetchArticles()  // 刷新列表
          } else {
            ElMessage.error(response.data.message || '删除失败')
          }
        } catch (error) {
          console.error('删除失败', error)
          ElMessage.error('删除失败，请稍后重试')
        }
      }).catch(() => {})
    },
    // 分页切换
    handlePageChange(page) {
      this.currentPage = page
      this.fetchArticles()
    },
    // 退出登录
    logout() {
      localStorage.removeItem('token')
      localStorage.removeItem('username')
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
}
.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}
</style>