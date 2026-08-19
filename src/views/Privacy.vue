<template>
  <div class="legal-container">
    <el-button text @click="$router.push('/')">&lt; 返回</el-button>
    <h2>隐私政策</h2>
    <div class="legal-body">
      <h3>一、我们收集的信息</h3>
      <p>1. 账号信息：用户名、昵称、邮箱、手机号（可选），用于登录、找回密码与通知。</p>
      <p>2. 内容信息：您发布的文章、评论、反馈。</p>
      <p>3. 日志信息：IP 地址、访问时间，仅用于安全审计与防滥用（保留 14 天）。</p>
      <h3>二、信息的使用</h3>
      <p>您的信息仅用于提供平台服务、安全防护与合规审计，不会出售给任何第三方。</p>
      <h3>三、信息的保护</h3>
      <p>1. 密码经 BCrypt 加盐哈希存储，任何人无法还原明文。</p>
      <p>2. 传输层使用 HTTPS 加密；对外展示的手机号、邮箱均脱敏。</p>
      <p>3. 数据库备份经加密后存储。</p>
      <h3>四、您的权利</h3>
      <p>您有权查询、更正、删除个人信息。可通过联系管理员邮箱申请注销账号，平台将在 15 个工作日内完成处理。</p>
      <h3>五、联系我们</h3>
      <p>隐私相关请求请联系站点管理员邮箱（见浏览页左下角）。</p>
    </div>
  </div>
</template>

<script>
export default { name: 'Privacy' }
</script>

<style scoped>
.legal-container { max-width: 760px; margin: 30px auto; padding: 20px; }
.legal-body { background: var(--card-bg); border: 1px solid var(--border); border-radius: 12px; padding: 24px; margin-top: 16px; line-height: 1.9; }
.legal-body h3 { margin: 18px 0 8px; color: var(--text); }
.legal-body p { color: var(--text-secondary); font-size: 14px; margin: 6px 0; }
</style>
