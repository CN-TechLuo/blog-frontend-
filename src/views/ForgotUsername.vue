<template>
  <div class="recovery-container">
    <el-card class="recovery-card">
      <template #header><strong>👤 找回账号</strong></template>
      <el-form label-width="80px">
        <el-form-item label="注册邮箱">
          <el-input v-model="email" placeholder="注册时填写的邮箱" />
        </el-form-item>
        <el-button type="primary" style="width:100%" @click="find" :loading="loading">查询账号</el-button>
      </el-form>

      <div v-if="searched" style="margin-top:16px">
        <el-alert v-if="usernames.length === 0" title="该邮箱未绑定任何账号" type="info" :closable="false" />
        <div v-else>
          <p style="font-size:13px;color:var(--text-secondary);margin-bottom:8px">该邮箱关联的账号：</p>
          <el-tag v-for="u in usernames" :key="u" style="margin:2px 6px" size="large">{{ u }}</el-tag>
          <div style="margin-top:16px">
            <el-link type="primary" @click="goForgot('forgot-password')">记得账号？去重置密码</el-link>
          </div>
        </div>
      </div>

      <div style="margin-top:12px;text-align:center;font-size:13px">
        <el-link type="primary" @click="goLogin">返回登录</el-link>
      </div>
    </el-card>
    <div class="browse-link">
      <el-link type="primary" @click="goBrowse">← 暂不找回，返回继续浏览</el-link>
    </div>
  </div>
</template>

<script>
import http from '@/utils/http'
import { ElMessage } from 'element-plus'

export default {
  name: 'ForgotUsername',
  data() {
    return { email: '', loading: false, searched: false, usernames: [] }
  },
  methods: {
    redirectQuery() {
      const redirect = this.$route.query.redirect
      return typeof redirect === 'string' && redirect ? { redirect } : {}
    },
    goLogin() {
      this.$router.push({ path: '/login', query: this.redirectQuery() })
    },
    goForgot(path) {
      this.$router.push({ path, query: this.redirectQuery() })
    },
    goBrowse() {
      const redirect = this.$route.query.redirect
      const target = typeof redirect === 'string' && (redirect === '/' || redirect.startsWith('/article/')) ? redirect : '/'
      this.$router.push(target)
    },
    async find() {
      if (!this.email.trim() || !/^[\w.-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(this.email.trim())) {
        return ElMessage.warning('请输入正确的邮箱地址')
      }
      this.loading = true
      try {
        const r = await http.post('/user/forgot-username', { email: this.email.trim() })
        if (r.data.success) {
          this.usernames = r.data.data || []
          this.searched = true
        } else {
          ElMessage.error(r.data.message)
        }
      } catch (e) {
        ElMessage.error(e.response?.data?.message || '查询失败')
      } finally { this.loading = false }
    }
  }
}
</script>

<style scoped>
.recovery-container { display: flex; flex-direction: column; align-items: center; padding: 60px 20px; }
.recovery-card { width: 420px; }
.browse-link { margin-top: 16px; text-align: center; }
</style>
