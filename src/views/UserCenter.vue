<template>
  <div class="user-center-container">
    <el-button type="text" @click="$router.push('/')">&lt; 返回列表</el-button>
    <h2>个人中心</h2>

    <el-card v-if="userInfo" style="max-width: 500px; margin-top: 20px">
      <template #header>头像设置</template>
      <div style="display:flex;align-items:center;gap:20px">
        <el-avatar :size="72" :src="userInfo.avatarUrl" :style="{ background: userInfo.avatarUrl ? 'transparent' : '#e8e8e8', fontSize: '28px', color: '#999' }">
          {{ userInfo.avatarUrl ? '' : (userInfo.username || 'U').charAt(0).toUpperCase() }}
        </el-avatar>
        <div>
          <el-upload :show-file-list="false" :auto-upload="false" :on-change="handleAvatarChange" accept="image/*">
            <el-button size="small" type="primary" :loading="uploading">上传新头像</el-button>
          </el-upload>
          <div style="font-size:12px;color:#999;margin-top:6px">支持 JPG/PNG，不超过 2MB</div>
        </div>
      </div>
    </el-card>

    <el-card v-if="userInfo" style="max-width: 500px; margin-top: 20px">
      <template #header>昵称设置</template>
      <div style="display:flex;align-items:center;gap:12px">
        <el-input v-model="nickname" placeholder="设置你的昵称" maxlength="30" show-word-limit style="max-width:260px" />
        <el-button type="primary" size="small" @click="updateNickname" :loading="nickSaving">保存</el-button>
      </div>
    </el-card>

    <el-card v-if="userInfo" style="max-width: 500px; margin-top: 20px">
      <template #header>绑定手机号</template>
      <div style="display:flex;align-items:center;gap:12px">
        <el-input v-model="phone" placeholder="输入11位手机号" maxlength="11" show-word-limit style="max-width:260px" />
        <el-button type="primary" size="small" @click="updatePhone" :loading="phoneSaving">保存</el-button>
      </div>
    </el-card>

    <el-card v-if="userInfo" style="max-width: 500px; margin-top: 20px">
      <template #header>用户信息</template>
      <el-descriptions :column="1" border>
        <el-descriptions-item label="用户ID">{{ userInfo.id }}</el-descriptions-item>
        <el-descriptions-item label="用户名">{{ userInfo.username }}</el-descriptions-item>
        <el-descriptions-item label="昵称">{{ userInfo.nickname || '未设置' }}</el-descriptions-item>
        <el-descriptions-item label="手机号">{{ userInfo.phone || '未绑定' }}</el-descriptions-item>
        <el-descriptions-item label="邮箱">{{ userInfo.email || '未设置' }}</el-descriptions-item>
        <el-descriptions-item label="注册时间">{{ formatDate(userInfo.createTime) }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <el-card v-if="userInfo" style="max-width: 500px; margin-top: 20px">
      <template #header>数据与账号</template>
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <el-button type="primary" plain @click="exportData" :loading="exporting">导出我的数据</el-button>
        <el-button type="danger" plain @click="requestDeleteAccount" :loading="deleting">注销账号</el-button>
      </div>
      <div style="font-size:12px;color:#999;margin-top:10px;line-height:1.7">
        依据《个人信息保护法》：可导出个人数据副本；注销后账号、文章、评论等全部个人数据将被永久删除，且无法恢复。
      </div>
    </el-card>

    <el-card style="max-width: 500px; margin-top: 20px">
      <template #header>修改密码</template>
      <el-form :model="passwordForm" label-width="100px" :rules="passwordRules" ref="passwordFormRef">
        <el-form-item label="原密码" prop="oldPassword">
          <el-input type="password" show-password v-model="passwordForm.oldPassword" placeholder="请输入原密码" />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input type="password" show-password v-model="passwordForm.newPassword" placeholder="请输入新密码(8-50位)" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="changePassword" :loading="changing">确认修改</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script>
import http from '@/utils/http'
import { ElMessage, ElMessageBox } from 'element-plus'

export default {
  name: 'UserCenter',
  data() {
    return {
      userInfo: null,
      changing: false,
      uploading: false,
      nickSaving: false,
      nickname: '',
      phoneSaving: false,
      phone: '',
      exporting: false,
      deleting: false,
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
    handleAvatarChange(file) {
      if (!file.raw.type.startsWith('image/')) { ElMessage.error('只支持图片格式'); return }
      if (file.raw.size > 2 * 1024 * 1024) { ElMessage.error('图片不能超过 2MB'); return }
      this.uploading = true
      const reader = new FileReader()
      reader.onload = async (e) => {
        try {
          const r = await http.post('/user/avatar', { image: e.target.result })
          if (r.data.success) { ElMessage.success('头像上传成功'); this.userInfo.avatarUrl = r.data.data; sessionStorage.setItem('avatar', r.data.data) }
          else { ElMessage.error(r.data.message || '上传失败') }
        } catch (err) { ElMessage.error('上传失败') }
        finally { this.uploading = false }
      }
      reader.readAsDataURL(file.raw)
    },
    async fetchUserInfo() {
      try {
        const response = await http.get('/user/me')
        if (response.data.success) {
          this.userInfo = response.data.data
          this.nickname = response.data.data.nickname || ''
          this.phone = response.data.data.phone || ''
        }
      } catch (error) { ElMessage.error('获取用户信息失败') }
    },
    async updateNickname() {
      if (!this.nickname.trim()) { ElMessage.warning('昵称不能为空'); return }
      this.nickSaving = true
      try {
        const r = await http.put('/user/nickname', { nickname: this.nickname.trim() })
        if (r.data.success) {
          ElMessage.success('昵称已更新')
          this.userInfo.nickname = this.nickname.trim()
          sessionStorage.setItem('nickname', this.nickname.trim())
        } else { ElMessage.error(r.data.message || '修改失败') }
      } catch (e) { ElMessage.error('修改失败') }
      finally { this.nickSaving = false }
    },
    async updatePhone() {
      if (!/^\d{11}$/.test(this.phone)) { ElMessage.warning('请输入正确的11位手机号'); return }
      this.phoneSaving = true
      try {
        const r = await http.put('/user/phone', { phone: this.phone })
        if (r.data.success) {
          ElMessage.success('手机号绑定成功')
          this.userInfo.phone = this.phone
        } else { ElMessage.error(r.data.message || '绑定失败') }
      } catch (e) { ElMessage.error('绑定失败') }
      finally { this.phoneSaving = false }
    },
    async changePassword() {
      const valid = await this.$refs.passwordFormRef.validate().catch(() => false)
      if (!valid) return

      this.changing = true
      try {
        const response = await http.put('/user/password', this.passwordForm)
        if (response.data.success) {
          ElMessage.success('密码修改成功，请重新登录')
          sessionStorage.clear()
          this.$router.push('/login')
        } else {
          ElMessage.error(response.data.message || '修改失败')
        }
      } catch (error) {
        ElMessage.error('修改失败')
      } finally {
        this.changing = false
      }
    },
    async exportData() {
      this.exporting = true
      try {
        const r = await http.get('/user/export-data')
        if (r.data.success) {
          const blob = new Blob([JSON.stringify(r.data.data, null, 2)], { type: 'application/json' })
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = `个人数据-${this.userInfo?.username || 'user'}-${new Date().toISOString().slice(0, 10)}.json`
          document.body.appendChild(a)
          a.click()
          document.body.removeChild(a)
          URL.revokeObjectURL(url)
          ElMessage.success('数据导出成功')
        } else {
          ElMessage.error(r.data.message || '导出失败')
        }
      } catch (e) {
        ElMessage.error('导出失败，请稍后重试')
      } finally {
        this.exporting = false
      }
    },
    async requestDeleteAccount() {
      try {
        const { value } = await ElMessageBox.prompt(
          '注销后所有个人数据将永久删除且无法恢复。请输入登录密码确认：',
          '注销账号',
          {
            confirmButtonText: '确认注销',
            cancelButtonText: '取消',
            inputType: 'password',
            inputPlaceholder: '请输入密码',
            inputValidator: v => (v ? true : '请输入密码'),
            type: 'warning'
          }
        )
        this.deleting = true
        const r = await http.post('/user/delete-account', { password: value })
        if (r.data.success) {
          ElMessage.success('账号已注销')
          sessionStorage.clear()
          this.$router.push('/')
        } else {
          ElMessage.error(r.data.message || '注销失败')
        }
      } catch (e) {
        if (e !== 'cancel' && e?.response) {
          ElMessage.error(e.response.data?.message || '注销失败')
        }
      } finally {
        this.deleting = false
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
