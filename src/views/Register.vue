<template>
  <div class="register-container">
    <h2>用户注册</h2>
    <el-form :model="formData" label-width="80px">
      <el-form-item label="用户名">
        <el-input v-model="formData.username" placeholder="请输入用户名" />
      </el-form-item>
      <el-form-item label="密码">
        <el-input type="password" show-password v-model="formData.password" placeholder="8-50位，含字母、数字、特殊字符" />
      </el-form-item>
      <el-form-item label="邮箱">
        <el-input v-model="formData.email" placeholder="请输入邮箱（可选）" />
      </el-form-item>
      <el-form-item label="手机号">
        <el-input v-model="formData.phone" placeholder="请输入手机号（可选）" maxlength="11" />
      </el-form-item>
      <el-form-item label="验证码">
        <CaptchaInput ref="captcha" />
      </el-form-item>
    </el-form>
    <div class="action-row">
      <el-button type="primary" @click="register">注册</el-button>
      <el-link type="primary" @click="goLogin" class="login-link">已有账号？去登录</el-link>
    </div>
    <div class="agreement-row">
      <el-checkbox v-model="agreed">
        <span>我已阅读并同意</span>
        <el-link type="primary" @click.stop="$router.push('/agreement')">《用户协议》</el-link>与
        <el-link type="primary" @click.stop="$router.push('/privacy')">《隐私政策》</el-link>
      </el-checkbox>
    </div>
    <div class="browse-link">
      <el-link type="primary" @click="goBrowse($router)">← 暂不注册，返回继续浏览</el-link>
    </div>
  </div>
</template>

<script>
import http from '@/utils/http'
import CaptchaInput from '@/components/CaptchaInput.vue'
import { redirectQuery, goBrowse } from '@/utils/guestNav'
import { ElMessage } from 'element-plus'

export default {
  name: 'Register',
  components: { CaptchaInput },
  data() {
    return {
      formData: {
        username: '',
        password: '',
        email: '',
        phone: ''
      },
      agreed: false
    }
  },
  mounted() {
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('refreshToken')
  },
  methods: {
    redirectQuery,
    goBrowse,
    goLogin() {
      this.$router.push({ path: '/login', query: this.redirectQuery(this.$route) })
    },
    async register() {
      if (!this.agreed) {
        ElMessage.warning('请先阅读并同意用户协议与隐私政策')
        return
      }
      if (!this.formData.username || !this.formData.password) {
        ElMessage.error('用户名和密码不能为空')
        return
      }
      if (this.formData.username.length < 2) {
        ElMessage.error('用户名至少2位')
        return
      }
      if (this.formData.password.length < 8) {
        ElMessage.error('密码至少8位')
        return
      }
      if (this.formData.phone && !/^\d{11}$/.test(this.formData.phone)) {
        ElMessage.error('请输入正确的11位手机号或留空')
        return
      }
      if (!/[a-zA-Z]/.test(this.formData.password) || !/\d/.test(this.formData.password) ||
          !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(this.formData.password)) {
        ElMessage.error('密码必须同时包含字母、数字和特殊字符')
        return
      }
      if (this.formData.email && !/^[\w.-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(this.formData.email)) {
        ElMessage.error('邮箱格式不正确')
        return
      }
      try {
        const captcha = this.$refs.captcha ? this.$refs.captcha.getValue() : {}
        const response = await http.post('/user/register', { ...this.formData, ...captcha })
        if (response.data.success) {
          ElMessage.success(response.data.message)
          this.$router.push({ path: '/login', query: this.redirectQuery(this.$route) })
        } else {
          ElMessage.error(response.data.message)
          this.$refs.captcha?.refresh()
        }
      } catch (error) {
        const msg = error.response?.data?.message || '网络错误，请稍后重试'
        ElMessage.error(msg)
        this.$refs.captcha?.refresh()
      }
    }
  }
}
</script>

<style scoped>
.register-container {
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
.login-link {
  margin-left: 12px;
  white-space: nowrap;
}
.agreement-row {
  display: flex;
  justify-content: center;
  margin-top: 4px;
  text-align: center;
}
.agreement-row :deep(.el-checkbox) {
  white-space: nowrap;
  margin-right: 0;
}
.agreement-row :deep(.el-checkbox__input) {
  flex-shrink: 0;
}
.agreement-row :deep(.el-checkbox__label) {
  white-space: nowrap;
  font-size: 13px;
}
.browse-link {
  text-align: center;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
}
@media (max-width: 480px) {
  .register-container { margin: 40px auto; padding: 18px; }
}
</style>