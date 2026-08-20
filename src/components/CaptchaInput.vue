<template>
  <div class="captcha-wrap">
    <el-input v-model="answer" placeholder="验证码" maxlength="8" class="captcha-answer"
      @keyup.enter="$emit('enter')" />
    <div class="captcha-img" @click="refresh" title="点击刷新验证码">
      <img v-if="svg" :src="'data:image/svg+xml;utf8,' + encodeURIComponent(svg)" alt="验证码" />
      <span v-else class="captcha-loading">加载中</span>
    </div>
  </div>
</template>

<script>
import http from '@/utils/http'

export default {
  name: 'CaptchaInput',
  emits: ['enter'],
  data() {
    return {
      captchaId: '',
      svg: '',
      answer: '',
      enabled: true
    }
  },
  mounted() {
    this.refresh()
  },
  methods: {
    async refresh() {
      this.answer = ''
      try {
        const r = await http.get('/captcha')
        if (r.data.success) {
          this.captchaId = r.data.data.captchaId
          this.svg = r.data.data.svg
          this.enabled = r.data.data.enabled !== false
        }
      } catch (e) {
        this.svg = ''
      }
    },
    getValue() {
      return { captchaId: this.captchaId, captchaAnswer: this.answer }
    }
  }
}
</script>

<style scoped>
.captcha-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.captcha-answer {
  width: 130px;
  flex-shrink: 0;
}
.captcha-img {
  height: 32px;
  cursor: pointer;
  border: 1px solid var(--border, #dcdfe6);
  border-radius: 4px;
  overflow: hidden;
  display: flex;
  align-items: center;
  flex-shrink: 0;
}
.captcha-img img {
  height: 30px;
  width: auto;
  display: block;
}
.captcha-loading {
  font-size: 12px;
  color: #999;
  padding: 0 8px;
}
</style>
