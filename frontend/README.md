# 博客点赞系统前端

Vite + Vue 3（`<script setup>` + TypeScript）+ Pinia + Vue Router + Tailwind CSS 3 + axios。

## 启动

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

后端需运行在 `http://localhost:8080`。`vite.config.ts` 已把 `/api` 代理到后端（后端 `spring.mvc.servlet.path=/api`），登录依赖的 session cookie 通过同源代理正常工作。

如需绕过代理直连后端（依赖后端 `CorsConfig`），把 `.env.example` 复制为 `.env.local` 并设置 `VITE_API_BASE_URL=http://localhost:8080/api`。

```bash
npm run typecheck  # vue-tsc 类型检查
npm run build      # 产物输出到 dist/
```

## 目录

```
src/
  api/          http.ts（axios 封装/拦截器）、types.ts（接口类型）、blog/thumb/user.ts
  stores/       user.ts（登录态）、blog.ts（列表与详情缓存）、thumb.ts（点赞全局状态 + 防抖）
  components/   BlogCard / ThumbButton / LoginBadge / ApiLoader / VirtualBlogGrid / LoginModal / ToastHost
  views/        BlogListPage / BlogDetailModal
  composables/  toast.ts、useVisitHistory.ts（localStorage 浏览记录）
  utils/        format.ts
```

## 接口对照

| 功能 | 方法 | 路径 |
| --- | --- | --- |
| 博客列表 | GET | `/api/blog/list` |
| 博客详情 | GET | `/api/blog/get?blogId=` |
| 点赞 / 取消 | POST | `/api/thumb/do`、`/api/thumb/undo`，body `{ blogId }` |
| 登录 | GET | `/api/user/login?userId=` |
| 当前用户 | GET | `/api/user/get/login` |

响应统一为 `{ code, data, message }`，`code === 0` 成功，`40100/40101` 视为未登录并弹出登录框。

## 关键实现

- **点赞防抖**：`stores/thumb.ts` 每次点击立即乐观更新 UI，350ms 内的连续点击合并为一次 `do`/`undo` 请求；失败自动回滚并重新校验登录态。
- **全局同步**：列表卡片与详情弹窗都读取同一个 `thumbStore`，任意一处点赞另一处实时变化。
- **虚拟滚动**：`VirtualBlogGrid.vue` 按容器宽度计算 1/2/4 列，按行虚拟化，只渲染视口上下各 2 行；封面使用 `aspect-video`，卡片信息区固定 166px 以保证行高可计算；卡片封面通过 `srcset` 按视口加载 800px 小图或原图。
- **详情弹窗**：详情是 `/blog/:id` 嵌套路由，以弹窗覆盖在列表之上，可以直接访问/刷新/后退，关闭走 `router.push('/')`。
- **浏览记录**：打开详情后写入 `localStorage`（键 `upvote:blog-visits`，最多 8 条），列表页顶部可点击回看或清空。

## API 类型生成

`src/api/types.ts` 按后端 Controller 手写了等价类型。后端启动后可执行：

```bash
npm run gen:api    # openapi-typescript http://localhost:8080/api/v3/api-docs -o src/api/schema.d.ts
```

生成的 `schema.d.ts` 可用于对照或替换手写类型。

## Nginx 部署（静态托管 + 反向代理 + 负载均衡）

配置见 `deploy/nginx/upvote.conf`。前端保持默认的 `/api` 相对路径（不要设置 `VITE_API_BASE_URL`），构建后由 Nginx 托管 `dist/` 并把 `/api/` 转发到后端。

```bash
cd frontend && npm run build
brew install nginx
mkdir -p /opt/homebrew/etc/nginx/servers
cp ../deploy/nginx/upvote.conf /opt/homebrew/etc/nginx/servers/upvote.conf
nginx -t && brew services start nginx
# 访问 http://localhost:8088
```

多实例时启动多个后端（`--server.port=8081` 等），在 `upstream thumb_backend` 中列出即可；项目使用 Spring Session + Redis，无需会话粘滞。
