<template>
  <div class="login-container">
    <h2>用户登录</h2>
    <el-form :model="formData" label-width="80px">
      <el-form-item label="用户名">
        <el-input v-model="formData.username" placeholder="请输入用户名" />
      </el-form-item>
      <el-form-item label="密码">
        <el-input type="password" v-model="formData.password" placeholder="请输入密码" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="login">登录</el-button>
        <el-button @click="$router.push('/register')">没有账号？去注册</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script>
import axios from 'axios'
import { ElMessage } from 'element-plus'

export default {
  name: 'Login',
  data() {
    return {
      formData: {
        username: '',
        password: ''
      }
    }
  },
  methods: {
    async login() {
      if (!this.formData.username || !this.formData.password) {
        ElMessage.error('用户名和密码不能为空')
        return
      }
      try {
        const response = await axios.post('/api/user/login', this.formData)
        if (response.data.success) {
          // 后端返回结构: { success, message, data: { token, username, userId } }
          const { token, username, userId } = response.data.data
          localStorage.setItem('token', token)
          localStorage.setItem('username', username)
          localStorage.setItem('userId', userId)
          ElMessage.success('登录成功')
          // 跳转到文章列表页
          this.$router.push('/')
        } else {
          ElMessage.error(response.data.message || '登录失败')
        }
      } catch (error) {
        console.error('登录失败', error)
        const msg = error.response?.data?.message || '登录失败，请检查用户名或密码'
        ElMessage.error(msg)
      }
    }
  }
}
</script>

<style scoped>
.login-container {
  width: 400px;
  margin: 100px auto;
  padding: 20px;
  border: 1px solid #ddd;
  border-radius: 8px;
}
</style>