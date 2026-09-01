<template>
  <div class="feedback-container">
    <el-button type="text" @click="$router.push('/')">&lt; 返回列表</el-button>
    <h2>帮助与反馈</h2>

    <el-alert v-if="contactEmail" type="info" :closable="false" style="margin-top: 16px">
      <template #title>
        如需紧急帮助，请联系管理员邮箱：<a :href="`mailto:${contactEmail}`" style="color: var(--primary)">{{ contactEmail }}</a>
      </template>
    </el-alert>

    <el-card style="margin-top: 20px">
      <template #header>提交反馈</template>
      <el-form :model="form" label-width="80px" :rules="rules" ref="formRef">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="简要描述您的问题或建议" maxlength="200" show-word-limit />
        </el-form-item>
        <el-form-item label="内容" prop="content">
          <el-input
            v-model="form.content"
            type="textarea"
            :rows="5"
            placeholder="请详细描述您遇到的问题或建议..."
            maxlength="1000"
            show-word-limit
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="submit" :loading="submitting">提交反馈</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card style="margin-top: 20px">
      <template #header>我的反馈历史 ({{ total }})</template>
      <div v-if="feedbacks.length > 0">
        <div v-for="item in feedbacks" :key="item.id" class="feedback-item"
             @click="showDetail(item)" style="cursor: pointer">
          <div class="feedback-item-header">
            <span class="feedback-title">{{ item.title }}</span>
            <el-tag :type="item.status === 'pending' ? 'warning' : 'success'" size="small">
              {{ item.status === 'pending' ? '处理中' : '已处理' }}
            </el-tag>
          </div>
          <div class="feedback-item-meta">{{ formatDate(item.createTime) }}</div>
        </div>
        <div class="pagination" v-if="total > pageSize">
          <el-pagination background layout="prev, pager, next" :total="total"
            :page-size="pageSize" :current-page="currentPage" @current-change="handlePageChange" />
        </div>
      </div>
      <div v-else class="empty">暂无反馈记录</div>
    </el-card>

    <el-dialog v-model="detailVisible" title="反馈详情" width="500px">
      <div v-if="selectedFeedback">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="标题">{{ selectedFeedback.title }}</el-descriptions-item>
          <el-descriptions-item label="内容">{{ selectedFeedback.content }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="selectedFeedback.status === 'pending' ? 'warning' : 'success'" size="small">
              {{ selectedFeedback.status === 'pending' ? '处理中' : '已处理' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="提交时间">{{ formatDate(selectedFeedback.createTime) }}</el-descriptions-item>
        </el-descriptions>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import http from '@/utils/http'
import { ElMessage } from 'element-plus'

export default {
  name: 'FeedbackView',
  data() {
    return {
      form: { title: '', content: '' },
      rules: {
        title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
        content: [{ required: true, message: '请输入内容', trigger: 'blur' }]
      },
      submitting: false,
      feedbacks: [],
      total: 0,
      currentPage: 1,
      pageSize: 10,
      detailVisible: false,
      selectedFeedback: null,
      contactEmail: ''
    }
  },
  mounted() {
    this.fetchList()
    this.fetchContactEmail()
  },
  methods: {
    async fetchContactEmail() {
      try {
        const r = await http.get('/site/contact-email')
        if (r.data.success) this.contactEmail = r.data.data.contactEmail || ''
      } catch (e) {}
    },
    async submit() {
      const valid = await this.$refs.formRef.validate().catch(() => false)
      if (!valid) return
      this.submitting = true
      try {
        const response = await http.post('/feedback', this.form)
        if (response.data.success) {
          ElMessage.success('反馈提交成功，感谢您的反馈')
          this.form = { title: '', content: '' }
          this.$refs.formRef.resetFields()
          this.currentPage = 1
          this.fetchList()
        } else {
          ElMessage.error(response.data.message || '提交失败')
        }
      } catch (error) {
        ElMessage.error('提交失败')
      } finally {
        this.submitting = false
      }
    },
    async fetchList() {
      try {
        const response = await http.get('/feedback', {
          params: { page: this.currentPage, pageSize: this.pageSize }
        })
        if (response.data.success) {
          this.feedbacks = response.data.data.data
          this.total = response.data.data.total
        }
      } catch (error) {
        // silently fail
      }
    },
    showDetail(item) {
      this.selectedFeedback = item
      this.detailVisible = true
    },
    handlePageChange(page) {
      this.currentPage = page
      this.fetchList()
    },
    formatDate(dateStr) {
      if (!dateStr) return ''
      const date = new Date(dateStr)
      return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')} ${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}`
    }
  }
}
</script>

<style scoped>
.feedback-container {
  max-width: 700px;
  margin: 50px auto;
  padding: 20px;
}
.feedback-item {
  padding: 15px 0;
  border-bottom: 1px solid #f0f0f0;
}
.feedback-item:last-child {
  border-bottom: none;
}
.feedback-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}
.feedback-title {
  font-weight: bold;
  color: #333;
}
.feedback-item-meta {
  color: #999;
  font-size: 12px;
}
.pagination {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}
.empty {
  text-align: center;
  color: #999;
  padding: 30px;
}
@media (max-width: 640px) {
  .feedback-container { padding: 12px; }
}
</style>
