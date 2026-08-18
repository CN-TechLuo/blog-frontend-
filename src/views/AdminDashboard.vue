<template>
  <div class="admin-dashboard">
    <el-button text @click="$router.push('/')">&lt; 返回</el-button>
    <h2>🛡️ 管理后台</h2>

    <el-tabs v-model="tab">
      <el-tab-pane label="统计概览" name="stats">
        <div class="stat-grid" v-if="stats">
          <el-statistic title="用户数" :value="stats.users" />
          <el-statistic title="文章数" :value="stats.articles" />
          <el-statistic title="评论数" :value="stats.comments" />
          <el-statistic title="反馈数" :value="stats.feedback" />
          <el-statistic title="点赞数" :value="stats.likes" />
        </div>

        <el-card style="margin-top:24px;max-width:520px">
          <template #header>站点设置</template>
          <div class="email-setting">
            <el-input v-model="contactEmail" placeholder="管理员联系邮箱（浏览页左下角与反馈页展示，留空则不显示）" clearable style="flex:1">
              <template #prepend>管理员邮箱</template>
            </el-input>
            <el-button type="primary" @click="saveContactEmail" :loading="savingEmail">保存</el-button>
          </div>
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="用户管理" name="users">
        <el-table :data="users" style="width:100%">
          <el-table-column prop="id" label="ID" width="60" />
          <el-table-column prop="username" label="用户名" />
          <el-table-column prop="nickname" label="昵称" />
          <el-table-column prop="email" label="邮箱" />
          <el-table-column prop="role" label="角色" width="80">
            <template #default="{row}"><el-tag :type="row.role==='admin'?'danger':''" size="small">{{ row.role }}</el-tag></template>
          </el-table-column>
          <el-table-column label="操作" width="100">
            <template #default="{row}">
              <el-button v-if="row.role!=='admin'" type="danger" size="small" @click="deleteUser(row.id)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination v-if="usersTotal > usersPageSize" background layout="prev, pager, next"
          :total="usersTotal" :page-size="usersPageSize" :current-page="usersPage"
          @current-change="p => { usersPage = p; loadUsers() }" style="margin-top:12px;justify-content:flex-end" />
      </el-tab-pane>

      <el-tab-pane label="文章管理" name="articles">
        <el-table :data="articles" style="width:100%">
          <el-table-column prop="id" label="ID" width="60" />
          <el-table-column prop="title" label="标题" />
          <el-table-column prop="viewCount" label="阅读" width="80" />
          <el-table-column prop="likeCount" label="点赞" width="80" />
          <el-table-column label="操作" width="100">
            <template #default="{row}">
              <el-button type="danger" size="small" @click="deleteArticle(row.id)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination v-if="articlesTotal > articlesPageSize" background layout="prev, pager, next"
          :total="articlesTotal" :page-size="articlesPageSize" :current-page="articlesPage"
          @current-change="p => { articlesPage = p; loadArticles() }" style="margin-top:12px;justify-content:flex-end" />
      </el-tab-pane>

      <el-tab-pane label="反馈管理" name="feedback">
        <el-table :data="feedbacks" style="width:100%">
          <el-table-column prop="id" label="ID" width="60" />
          <el-table-column prop="title" label="标题" />
          <el-table-column prop="username" label="用户" width="120" />
          <el-table-column prop="status" label="状态" width="100">
            <template #default="{row}">
              <el-tag :type="row.status==='resolved'?'success':'warning'" size="small">{{ row.status === 'resolved' ? '已处理' : '待处理' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100">
            <template #default="{row}">
              <el-button v-if="row.status!=='resolved'" type="primary" size="small" @click="resolveFeedback(row.id)">处理</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination v-if="feedbacksTotal > feedbacksPageSize" background layout="prev, pager, next"
          :total="feedbacksTotal" :page-size="feedbacksPageSize" :current-page="feedbacksPage"
          @current-change="p => { feedbacksPage = p; loadFeedback() }" style="margin-top:12px;justify-content:flex-end" />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script>
import http from '@/utils/http'
import { ElMessage, ElMessageBox } from 'element-plus'

export default {
  name: 'AdminDashboard',
  data() {
    return {
      tab: 'stats', stats: null,
      contactEmail: '', savingEmail: false,
      users: [], usersTotal: 0, usersPage: 1, usersPageSize: 20,
      articles: [], articlesTotal: 0, articlesPage: 1, articlesPageSize: 20,
      feedbacks: [], feedbacksTotal: 0, feedbacksPage: 1, feedbacksPageSize: 20
    }
  },
  mounted() { this.loadStats(); this.loadContactEmail() },
  methods: {
    async loadContactEmail() {
      try {
        const r = await http.get('/admin/contact-email')
        if (r.data.success) this.contactEmail = r.data.data.contactEmail || ''
      } catch (e) {}
    },
    async saveContactEmail() {
      const email = this.contactEmail.trim()
      if (email && !/^[\w.-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(email)) {
        ElMessage.error('邮箱格式不正确')
        return
      }
      this.savingEmail = true
      try {
        const r = await http.put('/admin/contact-email', { email })
        if (r.data.success) {
          ElMessage.success('已保存')
          this.contactEmail = email
        } else {
          ElMessage.error(r.data.message || '保存失败')
        }
      } catch (e) {
        ElMessage.error('保存失败')
      } finally {
        this.savingEmail = false
      }
    },
    async loadStats() {
      try { const r = await http.get('/admin/stats'); if (r.data.success) this.stats = r.data.data } catch (e) {}
    },
    async loadUsers() {
      try {
        const r = await http.get('/admin/users', { params: { page: this.usersPage, pageSize: this.usersPageSize } })
        if (r.data.success) {
          this.users = r.data.data.data
          this.usersTotal = r.data.data.total
        }
      } catch (e) {}
    },
    async loadArticles() {
      try {
        const r = await http.get('/admin/articles', { params: { page: this.articlesPage, pageSize: this.articlesPageSize } })
        if (r.data.success) {
          this.articles = r.data.data.data
          this.articlesTotal = r.data.data.total
        }
      } catch (e) {}
    },
    async loadFeedback() {
      try {
        const r = await http.get('/admin/feedback', { params: { page: this.feedbacksPage, pageSize: this.feedbacksPageSize } })
        if (r.data.success) {
          this.feedbacks = r.data.data.data
          this.feedbacksTotal = r.data.data.total
        }
      } catch (e) {}
    },
    handleTabChange(tab) {
      if (tab === 'users' && this.users.length === 0) this.loadUsers()
      else if (tab === 'articles' && this.articles.length === 0) this.loadArticles()
      else if (tab === 'feedback' && this.feedbacks.length === 0) this.loadFeedback()
    },
    async deleteUser(id) {
      await ElMessageBox.confirm('确定删除该用户？', '提示', { type: 'warning' })
      try { const r = await http.delete(`/admin/user/${id}`); if (r.data.success) { ElMessage.success('已删除'); this.loadUsers() } else ElMessage.error(r.data.message) } catch (e) {}
    },
    async deleteArticle(id) {
      await ElMessageBox.confirm('确定删除该文章？', '提示', { type: 'warning' })
      try { const r = await http.delete(`/admin/article/${id}`); if (r.data.success) { ElMessage.success('已删除'); this.loadArticles() } else ElMessage.error(r.data.message) } catch (e) {}
    },
    async resolveFeedback(id) {
      try { const r = await http.put(`/admin/feedback/${id}`, { status: 'resolved' }); if (r.data.success) { ElMessage.success('已处理'); this.loadFeedback() } } catch (e) {}
    }
  },
  watch: {
    tab(val) { this.handleTabChange(val) }
  }
}
</script>

<style scoped>
.admin-dashboard { max-width: 960px; margin: 30px auto; padding: 20px; }
.stat-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; margin-top: 16px; }
.email-setting { display: flex; gap: 10px; align-items: center; }
@media (max-width: 768px) { .stat-grid { grid-template-columns: repeat(2, 1fr); } }
</style>
