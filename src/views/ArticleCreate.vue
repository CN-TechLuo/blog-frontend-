<template>
  <div class="article-create-container">
    <el-button type="text" @click="$router.push('/')">&lt; 返回列表</el-button>

    <h2>{{ isEditMode ? '编辑文章' : '发布新文章' }}</h2>

    <el-form :model="form" label-width="80px" :rules="rules" ref="formRef">
      <el-form-item label="标题" prop="title">
        <el-input v-model="form.title" placeholder="请输入标题" maxlength="200" show-word-limit />
      </el-form-item>

      <el-form-item label="正文" prop="content">
        <div style="display: flex; flex-direction: column; gap: 8px; width: 100%">
          <el-input
            type="textarea"
            v-model="form.content"
            placeholder="请输入正文内容"
            :rows="15"
          />
          <div style="display: flex; gap: 8px">
            <el-button size="small" @click="aiSummarize" :loading="aiSummarizing" :disabled="!form.content">
              🤖 AI 生成摘要
            </el-button>
            <el-button size="small" @click="aiPolish" :loading="aiPolishing" :disabled="!form.content">
              ✨ AI 润色
            </el-button>
          </div>
        </div>
      </el-form-item>

      <el-form-item label="封面">
        <div style="display:flex;align-items:center;gap:10px">
          <el-upload :show-file-list="false" :auto-upload="false" :on-change="handleCover" accept="image/*">
            <el-button size="small">选择封面</el-button>
          </el-upload>
          <img v-if="form.coverUrl" :src="form.coverUrl" style="height:60px;border-radius:6px" />
          <el-button v-if="form.coverUrl" size="small" @click="form.coverUrl=''" text>移除</el-button>
        </div>
      </el-form-item>

      <el-form-item label="摘要" prop="summary" v-if="form.summary">
        <el-input v-model="form.summary" type="textarea" :rows="2" maxlength="500" show-word-limit
          placeholder="AI 生成的摘要，可手动编辑" />
      </el-form-item>

      <el-form-item label="AI 标识">
        <el-checkbox v-model="form.aiGenerated">
          本文含 AI 生成内容（发布后将显著标识，依据深度合成管理规定）
        </el-checkbox>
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
import http from '@/utils/http'
import { ElMessage } from 'element-plus'

export default {
  name: 'ArticleCreate',
  data() {
    return {
      form: {
        id: null,
        title: '',
        content: '',
        coverUrl: '',
        summary: '',
        aiGenerated: false
      },
      submitting: false,
      aiSummarizing: false,
      aiPolishing: false,
      rules: {
        title: [{ required: true, message: '请输入标题', trigger: 'blur' },
                { max: 200, message: '标题不能超过200字', trigger: 'blur' }],
        content: [{ required: true, message: '请输入正文内容', trigger: 'blur' }]
      }
    }
  },
  computed: {
    isEditMode() {
      return !!this.$route.params.id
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
        const response = await http.get(`/article/${id}`)
        if (response.data.success) {
          const article = response.data.data
          this.form.id = article.id
          this.form.title = article.title
          this.form.content = article.content
          this.form.coverUrl = article.coverUrl || ''
          this.form.summary = article.summary || ''
          this.form.aiGenerated = !!article.aiGenerated
        } else {
          ElMessage.error(response.data.message || '加载文章失败')
          this.$router.push('/')
        }
      } catch (error) {
        ElMessage.error('加载文章失败')
        this.$router.push('/')
      }
    },
    handleCover(file) {
      if (!file.raw.type.startsWith('image/')) { ElMessage.error('只支持图片'); return }
      if (file.raw.size > 2 * 1024 * 1024) { ElMessage.error('图片不能超过 2MB'); return }
      const reader = new FileReader()
      reader.onload = (e) => {
        this.uploadCoverBase64(e.target.result)
      }
      reader.readAsDataURL(file.raw)
    },
    async uploadCoverBase64(dataUrl) {
      try {
        const r = await http.post('/cover/upload', { image: dataUrl })
        if (r.data.success) this.form.coverUrl = r.data.data
        else ElMessage.error(r.data.message)
      } catch (e) { ElMessage.error('封面上传失败') }
    },
    async aiSummarize() {
      if (!this.form.content.trim()) return
      this.aiSummarizing = true
      try {
        const response = await http.post('/ai/summarize', { content: this.form.content })
        if (response.data.success) {
          this.form.summary = response.data.data.result
          this.form.aiGenerated = true
          ElMessage.success('摘要已生成')
        } else {
          ElMessage.warning(response.data.message || 'AI 摘要生成失败')
        }
      } catch (error) {
        ElMessage.error('AI 服务不可用')
      } finally {
        this.aiSummarizing = false
      }
    },
    async aiPolish() {
      if (!this.form.content.trim()) return
      this.aiPolishing = true
      try {
        const response = await http.post('/ai/polish', { content: this.form.content })
        if (response.data.success) {
          this.form.content = response.data.data.result
          this.form.aiGenerated = true
          ElMessage.success('润色完成')
        } else {
          ElMessage.warning(response.data.message || 'AI 润色失败')
        }
      } catch (error) {
        ElMessage.error('AI 服务不可用')
      } finally {
        this.aiPolishing = false
      }
    },
    async submit() {
      const valid = await this.$refs.formRef.validate().catch(() => false)
      if (!valid) return

      this.submitting = true
      try {
        let response
        if (this.isEditMode) {
          response = await http.put('/article/update', this.form)
        } else {
          response = await http.post('/article/create', this.form)
        }

        if (response.data.success) {
          ElMessage.success(response.data.message || (this.isEditMode ? '编辑成功' : '发布成功'))
          this.$router.push('/')
        } else {
          ElMessage.error(response.data.message || '操作失败')
        }
      } catch (error) {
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
@media (max-width: 640px) {
  .article-create-container { padding: 12px; }
}
</style>