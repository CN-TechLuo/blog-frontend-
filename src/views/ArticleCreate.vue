<template>
  <div class="article-create-container">
    <el-button type="text" @click="$router.push('/')">&lt; 返回列表</el-button>

    <h2>{{ isEditMode ? '编辑文章' : '发布新文章' }}</h2>

    <el-form :model="form" label-width="80px" :rules="rules" ref="formRef">
      <el-form-item label="标题" prop="title">
        <el-input v-model="form.title" placeholder="请输入标题" />
      </el-form-item>

      <el-form-item label="正文" prop="content">
        <el-input
          type="textarea"
          v-model="form.content"
          placeholder="请输入正文内容"
          :rows="15"
        />
      </el-form-item>

      <el-form-item>
        <el-button type="primary" @click="submit" :loading="submitting">
          {{ isEditMode ? '保存修改' : '发布' }}
        </el-button>
        <el-button @click="$router.push('/')">取消</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script>
import axios from 'axios'
import { ElMessage } from 'element-plus'

export default {
  name: 'ArticleCreate',
  data() {
    return {
      form: {
        id: null,        // 编辑时需要
        title: '',
        content: ''
      },
      submitting: false,
      rules: {
        title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
        content: [{ required: true, message: '请输入正文内容', trigger: 'blur' }]
      }
    }
  },
  computed: {
    isEditMode() {
      return !!this.$route.params.id   // 如果路由中有 id 参数，则为编辑模式
    }
  },
  mounted() {
    if (this.isEditMode) {
      this.fetchArticle()
    }
  },
  methods: {
    async fetchArticle() {
      const id = this.$route.params.id
      try {
        const token = localStorage.getItem('token')
        const response = await axios.get(`/api/article/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        // 后端返回: { success, message, data: { id, title, content, ... } }
        if (response.data.success) {
          const article = response.data.data
          this.form.id = article.id
          this.form.title = article.title
          this.form.content = article.content
        } else {
          ElMessage.error(response.data.message || '加载文章失败')
          this.$router.push('/')
        }
      } catch (error) {
        console.error('获取文章失败', error)
        ElMessage.error('加载文章失败')
        this.$router.push('/')
      }
    },
    async submit() {
      // 表单验证
      const valid = await this.$refs.formRef.validate().catch(() => false)
      if (!valid) return

      this.submitting = true
      try {
        const token = localStorage.getItem('token')
        let response
        if (this.isEditMode) {
          // 编辑
          response = await axios.put('/api/article/update', this.form, {
            headers: { Authorization: `Bearer ${token}` }
          })
        } else {
          // 发布
          response = await axios.post('/api/article/create', this.form, {
            headers: { Authorization: `Bearer ${token}` }
          })
        }

        // 后端返回的是纯文本（如“发布成功，文章ID=xx”或“编辑成功”）
        if (response.data.success) {
          ElMessage.success(response.data.message || (this.isEditMode ? '编辑成功' : '发布成功'))
          this.$router.push('/')
        } else {
          ElMessage.error(response.data.message || '操作失败')
        }
      } catch (error) {
        console.error('提交失败', error)
        ElMessage.error('操作失败，请稍后重试')
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style scoped>
.article-create-container {
  max-width: 800px;
  margin: 50px auto;
  padding: 20px;
}
</style>