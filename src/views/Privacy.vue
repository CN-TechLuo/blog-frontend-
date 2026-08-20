<template>
  <div class="legal-container">
    <el-button text @click="$router.push('/')">&lt; 返回</el-button>
    <h2>隐私政策</h2>
    <div class="legal-body">
      <h3>一、我们收集的信息</h3>
      <p>1. 账号信息：用户名、昵称、邮箱、手机号（可选），用于登录、找回密码与通知。</p>
      <p>2. 内容信息：您发布的文章、评论、反馈。</p>
      <p>3. 日志信息：IP 地址、访问时间，仅用于安全审计与防滥用，按法律要求保留 180 天。</p>
      <h3>二、信息的使用</h3>
      <p>您的信息仅用于提供平台服务、安全防护与合规审计，不会出售给任何第三方。</p>
      <p>特别说明（AI 功能）：当您使用 AI 写作、AI 摘要、AI 润色等功能时，您提交的文本将被发送给第三方大模型服务商进行处理。请勿在 AI 输入中包含个人敏感信息（身份证号、银行卡号、住址等）。使用 AI 功能生成并发布的内容将依据《互联网信息服务深度合成管理规定》显著标识"AI 生成"。</p>
      <h3>三、信息的保护</h3>
      <p>1. 密码经 BCrypt 加盐哈希存储，任何人无法还原明文。</p>
      <p>2. 传输层使用 HTTPS 加密；对外展示的手机号、邮箱均脱敏。</p>
      <p>3. 数据库备份经加密后存储。</p>
      <h3>四、您的权利</h3>
      <p>1. 查询与更正：登录后可在个人中心查看、修改昵称、手机号等信息。</p>
      <p>2. 数据导出（可携带权）：个人中心 →「导出我的数据」可下载个人数据副本。</p>
      <p>3. 账号注销（删除权）：个人中心 →「注销账号」可永久删除账号及全部个人数据，注销后不可恢复。</p>
      <p>4. 投诉举报：对违规内容可点击「举报」按钮提交，平台将及时核实处理。</p>
      <h3>五、未成年人保护</h3>
      <p>若您未满 18 周岁，请在监护人指导下使用本平台，并由监护人阅读并同意本政策。</p>
      <h3>六、联系我们</h3>
      <p>隐私相关请求请联系站点管理员邮箱（见浏览页左下角），我们将在 15 个工作日内响应。</p>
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
