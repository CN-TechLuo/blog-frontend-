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
      // 简单校验：用户名和密码不能为空
      if (!this.formData.username || !this.formData.password) {
        this.$message.error('用户名和密码不能为空')
        return
      }
      try {
        // 注意：因为配置了代理，直接写 /api 即可，不用写 http://localhost:8080
        const response = await axios.post('/api/user/register', this.formData)
        // 后端返回的是 JSON：{ success: true, message: "注册成功" }
        if (response.data.success) {
          this.$message.success(response.data.message)
          // 注册成功，跳转到登录页
          this.$router.push('/login')
        } else {
          this.$message.error(response.data.message)
        }
      } catch (error) {
        console.error('注册失败', error)
        this.$message.error('网络错误，请稍后重试')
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