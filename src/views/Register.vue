<template>
  <!-- 模板部分：HTML结构 -->
  <div class="register-container">
    <h2>用户注册</h2>
    <!-- 表单：绑定 formData 数据，提交时调用 register 方法 -->
    <el-form :model="formData" label-width="80px">
      <el-form-item label="用户名">
        <el-input v-model="formData.username" placeholder="请输入用户名" />
      </el-form-item>
      <el-form-item label="密码">
        <el-input type="password" v-model="formData.password" placeholder="请输入密码" />
      </el-form-item>
      <el-form-item label="邮箱">
        <el-input v-model="formData.email" placeholder="请输入邮箱（可选）" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="register">注册</el-button>
        <el-button @click="$router.push('/login')">已有账号？去登录</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script>
// 导入 axios，用于发送 HTTP 请求
import axios from 'axios'
import { ElMessage } from 'element-plus'

export default {
  name: 'Register',
  // data：组件的数据，必须是函数形式
  data() {
    return {
      formData: {
        username: '',
        password: '',
        email: ''
      }
    }
  },
  methods: {
    async register() {
      // 前端校验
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
      if (!/[a-zA-Z]/.test(this.formData.password) || !/\d/.test(this.formData.password)) {
        ElMessage.error('密码必须同时包含字母和数字')
        return
      }
      try {
        const response = await axios.post('/api/user/register', this.formData)
        if (response.data.success) {
          ElMessage.success(response.data.message)
          this.$router.push('/login')
        } else {
          ElMessage.error(response.data.message)
        }
      } catch (error) {
        console.error('注册失败', error)
        // 优先显示后端返回的校验错误详情
        const msg = error.response?.data?.message || '网络错误，请稍后重试'
        ElMessage.error(msg)
      }
    }
  }
}
</script>

<style scoped>
.register-container {
  width: 400px;
  margin: 100px auto;
  padding: 20px;
  border: 1px solid #ddd;
  border-radius: 8px;
}
</style>