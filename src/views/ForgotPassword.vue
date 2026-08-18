<template>
  <div class="recovery-container">
    <el-card class="recovery-card">
      <template #header><strong>🔑 找回密码</strong></template>

      <div v-if="step === 1">
        <el-form label-width="80px">
          <el-form-item label="账号">
            <el-input v-model="form.account" placeholder="用户名或手机号" />
          </el-form-item>
          <el-form-item label="绑定验证">
            <el-input v-model="form.verify" placeholder="注册时绑定的邮箱或手机号" />
          </el-form-item>
          <el-button type="primary" style="width:100%" @click="requestReset" :loading="loading">
            发送重置凭证
          </el-button>
          <div style="margin-top:12px;text-align:center;font-size:13px;color:var(--text-secondary)">
            <el-link type="primary" @click="goForgot('forgot-username')">忘记账号？通过邮箱找回</el-link>
          </div>
        </el-form>
      </div>

      <div v-else>
        <el-alert v-if="devToken" type="warning" :closable="false" style="margin-bottom:12px">
          开发模式：重置令牌已返回，请复制使用（生产环境将通过邮件发送）
        </el-alert>
        <el-form label-width="80px">
          <el-form-item label="重置令牌">
            <el-input v-model="form.token" placeholder="输入邮件中的链接令牌或开发模式返回的令牌" />
          </el-form-item>
          <el-form-item label="新密码">
            <el-input v-model="form.newPassword" type="password" show-password placeholder="8-50位，含字母、数字、特殊字符" />
          </el-form-item>
          <el-button type="primary" style="width:100%" @click="doReset" :loading="loading">
            重置密码
          </el-button>
        </el-form>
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
  name: 'ForgotPassword',
  data() {
    return {
      step: 1, loading: false, devToken: '',
      form: { account: '', verify: '', token: '', newPassword: '' }
    }
  },
  created() {
    const token = this.$route.query.token
    if (token) { this.step = 2; this.form.token = String(token) }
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
    async requestReset() {
      if (!this.form.account.trim()) return ElMessage.warning('请输入账号')
      if (!this.form.verify.trim()) return ElMessage.warning('请输入绑定的邮箱或手机号')
      this.loading = true
      try {
        const r = await http.post('/user/forgot-password', {
          account: this.form.account, verify: this.form.verify
        })
        if (r.data.success) {
          this.devToken = r.data.data?.token || ''
          this.step = 2
          ElMessage.success(r.data.message || '请查收重置凭证')
        } else {
          ElMessage.error(r.data.message)
        }
      } catch (e) {
        ElMessage.error(e.response?.data?.message || '请求失败')
      } finally { this.loading = false }
    },
    async doReset() {
      if (!this.form.token.trim()) return ElMessage.warning('请输入重置令牌')
      if (this.form.newPassword.length < 8) return ElMessage.warning('密码至少8位')
      if (!/[a-zA-Z]/.test(this.form.newPassword) || !/\d/.test(this.form.newPassword)
          || !/[^a-zA-Z0-9]/.test(this.form.newPassword)) {
        return ElMessage.warning('密码必须包含字母、数字和特殊字符')
      }
      this.loading = true
      try {
        const r = await http.post('/user/reset-password', {
          token: this.form.token, newPassword: this.form.newPassword
        })
        if (r.data.success) {
          ElMessage.success('密码重置成功，请使用新密码登录')
          this.$router.push('/login')
        } else {
          ElMessage.error(r.data.message)
        }
      } catch (e) {
        ElMessage.error(e.response?.data?.message || '重置失败')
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
