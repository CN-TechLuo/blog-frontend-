# blog-frontend

博客系统前端 — 基于 Vue 3 + Vite + Element Plus + Axios

## 功能

- 用户注册 / 登录
- 文章列表（分页）
- 文章详情（浏览量统计、作者操作按钮）
- 发布 / 编辑 / 删除文章
- 路由守卫（未登录跳转登录页）

## 技术栈

- Vue 3 (Composition API 可选)
- Vue Router 4
- Element Plus 2
- Axios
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
