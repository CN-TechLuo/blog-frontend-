# blog-frontend

博客系统前端 — 基于 Vue 3 + Vite + Element Plus + Axios

## 功能

- 注册 / 登录 / 找回密码 / 找回用户名 / 个人中心（改资料、改密码、换头像）
- 信息流（热门/最新/关注流）+ 全文搜索 + 分页
- 文章详情（浏览量、Markdown 渲染、代码高亮）
- 发布 / 编辑 / 删除文章（含封面上传）
- 点赞 / 收藏 / 关注 / 评论 / 通知中心
- AI 智能助手面板：流式对话（多轮记忆、复制/修改/重新生成/清空）+ 写作/润色/摘要/标签/代码/翻译/SEO/校对等 12 种模式
- 管理后台：用户 / 文章 / 反馈管理（分页）
- 路由守卫（未登录跳转登录页）、401 自动刷新 Token

## 技术栈

- Vue 3 (Composition API 可选)
- Vue Router 4
- Element Plus 2
- Axios（封装 http 实例 + 静默刷新 Token）
- marked + highlight.js + DOMPurify（Markdown 渲染与 XSS 消毒）
- Vite 8

## 项目启动

```bash
npm install
npm run dev
```

前端开发服务器默认运行在 `http://localhost:5173`，API 请求通过 Vite proxy 转发至后端 `http://localhost:8080`。

## 生产构建

```bash
npm run build
```

产出在 `dist/` 目录。

## 后端仓库

[blog-system](https://github.com/CN-TechLuo/blog-system)

## License

MIT
