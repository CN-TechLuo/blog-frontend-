<template>
  <div class="login-container">
    <h2>用户登录</h2>
    <el-form :model="formData" label-width="80px">
      <el-form-item label="用户名">
        <el-input v-model="formData.username" placeholder="用户名/手机号" />
      </el-form-item>
      <el-form-item label="密码">
        <el-input type="password" show-password v-model="formData.password" placeholder="请输入密码" />
      </el-form-item>
      <el-form-item label="验证码">
        <CaptchaInput ref="captcha" />
      </el-form-item>
    </el-form>
    <div class="action-row">
      <el-button type="primary" @click="login">登录</el-button>
      <el-link type="primary" @click="goRegister" class="register-link">没有账号？去注册</el-link>
    </div>
    <div class="forgot-row">
      <el-link type="info" @click="goForgot('forgot-password')">忘记密码？</el-link>
      <el-link type="info" @click="goForgot('forgot-username')" class="forgot-username">忘记账号？</el-link>
    </div>
    <div class="agreement-row">
      <span>登录即代表您已阅读并同意</span>
      <el-link type="primary" @click="$router.push('/agreement')">《用户协议》</el-link>与
      <el-link type="primary" @click="$router.push('/privacy')">《隐私政策》</el-link>
    </div>
    <div class="browse-link">
      <el-link type="primary" @click="goBrowse($router)">← 暂不登录，返回继续浏览</el-link>
    </div>
  </div>
</template>

<script>
import http from '@/utils/http'
import CaptchaInput from '@/components/CaptchaInput.vue'
import { redirectQuery, goBrowse } from '@/utils/guestNav'
import { ElMessage } from 'element-plus'

export default {
  name: 'Login',
  components: { CaptchaInput },
  data() {
    return {
      formData: {
        username: '',
        password: ''
      }
    }
  },
  mounted() {
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('refreshToken')
  },
  methods: {
    redirectQuery,
    goBrowse,
    goRegister() {
      this.$router.push({ path: '/register', query: this.redirectQuery(this.$route) })
    },
    goForgot(path) {
      this.$router.push({ path, query: this.redirectQuery(this.$route) })
    },
    async loadRole() {
      try {
        const r = await http.get('/user/me')
        if (r.data.success) {
          sessionStorage.setItem('role', r.data.data.role || 'user')
          sessionStorage.setItem('nickname', r.data.data.nickname || '')
          sessionStorage.setItem('avatar', r.data.data.avatarUrl || '')
        }
      } catch (e) {}
    },
    async login() {
      if (!this.formData.username || !this.formData.password) {
        ElMessage.error('用户名和密码不能为空')
        return
      }
      try {
        const captcha = this.$refs.captcha ? this.$refs.captcha.getValue() : {}
        const response = await http.post('/user/login', { ...this.formData, ...captcha })
        if (response.data.success) {
          const { token, refreshToken, username, userId } = response.data.data
          sessionStorage.setItem('token', token)
          sessionStorage.setItem('refreshToken', refreshToken)
          sessionStorage.setItem('username', username)
          sessionStorage.setItem('userId', userId)
          await this.loadRole()
          ElMessage.success('登录成功')
          const redirect = this.$route.query.redirect
          this.$router.push(typeof redirect === 'string' && redirect ? redirect : '/')
        } else {
          ElMessage.error(response.data.message || '登录失败')
          this.$refs.captcha?.refresh()
        }
      } catch (error) {
        const msg = error.response?.data?.message || '登录失败，请检查用户名或密码'
        ElMessage.error(msg)
        this.$refs.captcha?.refresh()
      }
    }
  }
}
</script>

<style scoped>
.login-container {
  max-width: 400px;
  margin: 80px auto;
  padding: 24px;
  background: var(--card-bg);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: var(--shadow);
}
.action-row {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  margin-top: 16px;
}
.register-link {
  margin-left: 12px;
  white-space: nowrap;
}
.forgot-row {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 8px;
}
.forgot-username {
  margin-left: 16px;
}
.agreement-row {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 12px;
  font-size: 13px;
  color: var(--text-secondary, #666);
  white-space: nowrap;
  text-align: center;
}
.browse-link {
  text-align: center;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
}
@media (max-width: 480px) {
  .login-container { margin: 40px auto; padding: 18px; }
}
</style>
