<template>
  <div class="legal-container">
    <el-button text @click="$router.push('/')">&lt; 返回</el-button>
    <h2>用户协议</h2>
    <div class="legal-body">
      <h3>一、总则</h3>
      <p>欢迎使用智能博客。本协议是您与本平台之间就使用本平台服务所订立的协议。注册或使用本平台即视为您已阅读并同意本协议全部条款。</p>
      <h3>二、账号管理</h3>
      <p>1. 您应对账号下的全部行为负责，请妥善保管密码，不得出借、转让账号。</p>
      <p>2. 连续多次登录失败将触发账号临时锁定，属安全保护措施。</p>
      <p>3. 您有权随时联系管理员注销账号，注销后数据将按隐私政策处理。</p>
      <h3>三、内容规范</h3>
      <p>1. 您发布的文章、评论等内容应遵守法律法规，不得包含违法违规信息。</p>
      <p>2. 平台对违反规范的内容有权采取删除、封禁等措施，并配合监管部门调查。</p>
      <p>3. 您应确保发布内容不侵犯他人知识产权、隐私等合法权益。</p>
      <h3>四、服务变更与终止</h3>
      <p>平台可能因业务调整变更或终止部分服务，将尽可能提前公告。因不可抗力导致的服务中断，平台不承担责任。</p>
      <h3>五、其他</h3>
      <p>本协议的解释与适用受中华人民共和国法律管辖。如条款变更，平台将通过站内公告通知。</p>
    </div>
  </div>
</template>

<script>
export default { name: 'Agreement' }
</script>

<style scoped>
.legal-container { max-width: 760px; margin: 30px auto; padding: 20px; }
.legal-body { background: var(--card-bg); border: 1px solid var(--border); border-radius: 12px; padding: 24px; margin-top: 16px; line-height: 1.9; }
.legal-body h3 { margin: 18px 0 8px; color: var(--text); }
.legal-body p { color: var(--text-secondary); font-size: 14px; margin: 6px 0; }
</style>
