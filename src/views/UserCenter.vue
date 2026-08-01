<template>
  <div class="user-center-container">
    <el-button type="text" @click="$router.push('/')">&lt; 返回列表</el-button>
    <h2>个人中心</h2>

    <el-card v-if="userInfo" style="max-width: 500px; margin-top: 20px">
      <template #header>用户信息</template>
      <el-descriptions :column="1" border>
        <el-descriptions-item label="用户ID">{{ userInfo.id }}</el-descriptions-item>
        <el-descriptions-item label="用户名">{{ userInfo.username }}</el-descriptions-item>
        <el-descriptions-item label="邮箱">{{ userInfo.email || '未设置' }}</el-descriptions-item>
        <el-descriptions-item label="注册时间">{{ formatDate(userInfo.createTime) }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <el-card style="max-width: 500px; margin-top: 20px">
      <template #header>修改密码</template>
      <el-form :model="passwordForm" label-width="100px" :rules="passwordRules" ref="passwordFormRef">
        <el-form-item label="原密码" prop="oldPassword">
          <el-input type="password" v-model="passwordForm.oldPassword" placeholder="请输入原密码" />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input type="password" v-model="passwordForm.newPassword" placeholder="请输入新密码(8-50位)" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="changePassword" :loading="changing">确认修改</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script>
import axios from 'axios'
import { ElMessage } from 'element-plus'

export default {
  name: 'UserCenter',
  data() {
    return {
      userInfo: null,
      changing: false,
      passwordForm: {
        oldPassword: '',
        newPassword: ''
      },
      passwordRules: {
        oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
        newPassword: [
          { required: true, message: '请输入新密码', trigger: 'blur' },
          { min: 8, max: 50, message: '密码长度需在8-50位之间', trigger: 'blur' }
        ]
      }
    }
  },
  mounted() {
    this.fetchUserInfo()
  },
  methods: {
    async fetchUserInfo() {
      try {
        const token = localStorage.getItem('token')
        const response = await axios.get('/api/user/me', {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (response.data.success) {
          this.userInfo = response.data.data
        }
      } catch (error) {
        console.error('获取用户信息失败', error)
        ElMessage.error('获取用户信息失败')
      }
    },
    async changePassword() {
      const valid = await this.$refs.passwordFormRef.validate().catch(() => false)
      if (!valid) return

      this.changing = true
      try {
        const token = localStorage.getItem('token')
        const response = await axios.put('/api/user/password', this.passwordForm, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (response.data.success) {
          ElMessage.success('密码修改成功')
          this.passwordForm = { oldPassword: '', newPassword: '' }
          this.$refs.passwordFormRef.resetFields()
        } else {
          ElMessage.error(response.data.message || '修改失败')
        }
      } catch (error) {
        console.error('修改密码失败', error)
        ElMessage.error('修改失败')
      } finally {
        this.changing = false
      }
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
.user-center-container {
  max-width: 600px;
  margin: 50px auto;
  padding: 20px;
}
</style>
