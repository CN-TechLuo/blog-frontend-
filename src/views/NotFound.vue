<template>
  <div class="not-found">
    <p class="code">404</p>
    <p class="tip">页面不存在</p>
    <el-button type="primary" @click="$router.push('/')">返回首页</el-button>
  </div>
</template>

<script>
export default { name: 'NotFound' }
</script>

<style scoped>
.not-found { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 60vh; gap: 16px; }
.code { font-size: 72px; font-weight: 700; color: var(--text-secondary); }
.tip { font-size: 18px; color: var(--text-secondary); }
</style>
