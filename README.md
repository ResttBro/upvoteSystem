# 博客网 · 高并发文章点赞系统

基于 Spring Boot 3 + Redis + TiDB + Pulsar + Prometheus （+ Vue3 前端） 的高并发点赞系统。运用 Caffeine本地缓存+HeavyKeeper热点探测 + 异步批量处理 + 分布式存储 + Grafana监控 全面优化系统的性能、可扩展性和高可用性。

- 后端：Spring Boot 3 + Java 21 + MyBatis-Plus + MySQL + Redis + Pulsar + TiDB
- 前端：Vue 3 + TypeScript + Vite + Pinia + Vue Router + Tailwind CSS
- 部署：Docker Compose 一键启动依赖、Nginx 静态托管 + `/api` 反向代理（支持多后端实例负载均衡）

## 界面预览

| 首页 | 文章详情 | 登录弹窗 |
| --- | --- | --- |
| ![首页](docs/screenshots/home.jpg) | ![文章详情](docs/screenshots/detail.jpg) | ![登录弹窗](docs/screenshots/login.jpg) |

## 运行观测与压测速览

| Grafana 监控总览（QPS / 分位值 / 点赞成功率 / 缓存命中率） | JMeter 聚合报告（5010 线程 × 10 循环，登录 / 点赞 / 取消点赞） |
| --- | --- |
| ![Grafana 监控总览](docs/observability/grafana-overview.png) | ![JMeter 聚合报告](docs/benchmark/jmeter-aggregate.png) |

## 项目亮点

- **点赞写入高性能**：Redis Lua 脚本原子完成身份校验与点赞状态写入，接口不等待落库，事件通过 Pulsar 异步投递；本地单机压测匿名列表接口约 2.2k req/s、p99 约 38ms（见下方压测说明）。
- **数据最终一致**：Pulsar 批量消费（最多 1000 条 / 10s）、同批事件按 `(userId, blogId)` 合并、NACK/ACK 超时退避重试与死信队列，配合每日凌晨 2 点的 Redis ↔ MySQL 对账补偿任务。
- **热点读优化**：内置 HeavyKeeper + TopK 识别热点 Key，仅热点写入 Caffeine 本地缓存（5 分钟），避免全量本地缓存占用内存。
- **前端体验完整**：点赞乐观更新 + 350ms 防抖、列表与详情状态实时同步、失败自动回滚；卡片网格虚拟滚动，宽屏 4 列 / 窄屏 2 列自适应。
- **可运行、可复现**：Docker Compose 提供 MySQL / Redis / Pulsar 依赖环境，附带建表脚本、Nginx 配置、Prometheus 采集配置和压测脚本。

---

## 功能模块

| 模块 | 说明 |
| --- | --- |
| 文章浏览 | B/S 架构响应式文章卡片网格（宽屏 4 列 / 窄屏 2 列），16:9 封面图，长列表采用行级虚拟滚动只渲染视口附近内容 |
| 文章卡片 | 标题、摘要、发布日期、点赞按钮；悬停仅在标题下划线提示可点击，不缩放图片；小编号图通过 `srcset` 按需加载 |
| 文章详情 | 嵌套路由 `/blog/:id` 以弹窗覆盖在列表上，保留真实 URL 与浏览器前进/后退；正文按段落与图片渲染，自动跳过与封面重复的图片；支持 Esc 关闭、遮罩点击关闭 |
| 最近浏览 | 打开详情后写入 `localStorage`（最多 8 条），首页顶部可快速回看或一键清空 |
| 用户登录 | 输入数字用户 ID 登录，服务端把用户写入 Session（Spring Session + Redis 共享会话），登录态在当前浏览器内保持 |
| 点赞 / 取消点赞 | 乐观更新 + 350ms 防抖合并连续点击；列表与详情共享同一份 Pinia 状态，任意一处点赞另一处实时同步；请求失败自动回滚并重新校验登录态 |
| 未登录拦截 | 未登录点击点赞按钮时自动弹出登录框并提示，登录后重新拉取列表同步 `hasThumb` 状态 |
| 数据一致性 | Redis Lua 脚本保证点赞幂等；Pulsar 批量消费落库；NACK / ACK 超时退避重试与死信队列；每日凌晨 2 点对账任务补偿丢失事件 |
| 热点缓存 | `CacheManager` 使用 HeavyKeeper 检测热点 Key，命中热点后写入 Caffeine 本地缓存（5 分钟过期），降低 Redis 访问压力 |
| 可观测性 | Spring Boot Actuator + Micrometer Prometheus 指标，统计点赞成功 / 失败次数与 HTTP 分位耗时，附 `prometheus.yml` 采集配置 |
| 静态部署 | Nginx 托管前端 `dist/`，`/api/` 转发到后端上游，支持多实例负载均衡 |

---

## 项目架构

### 整体架构

```mermaid
flowchart LR
    subgraph Client["浏览器"]
        FE["Vue 3 前端<br/>列表 / 详情弹窗 / 登录 / 本地状态"]
    end

    subgraph Edge["接入层"]
        NGINX["Nginx :8088<br/>静态托管 + /api 反向代理"]
    end

    subgraph Backend["后端服务 · Spring Boot :8080（context-path: /api）"]
        CTRL["Controller 层<br/>Blog / Thumb / User"]
        SVC["Service 层<br/>点赞 / 博客 / 用户"]
        CACHE["CacheManager<br/>HeavyKeeper + Caffeine"]
        CONSUMER["ThumbConsumer<br/>批量消费 / 重试 / 死信"]
        JOB["ThumbReconcileJob<br/>每日对账补偿"]
    end

    subgraph Infra["基础设施"]
        MYSQL[("MySQL 8<br/>blog / thumb / user")]
        REDIS[("Redis<br/>点赞 Hash / Session / 缓存")]
        PULSAR[["Apache Pulsar<br/>thumb-topic / thumb-dlq-topic"]]
        PROM["Prometheus + Grafana"]
    end

    FE --> NGINX --> CTRL
    CTRL --> SVC
    SVC --> CACHE
    CACHE --> REDIS
    SVC --> REDIS
    SVC --> MYSQL
    SVC -->|发送点赞事件| PULSAR
    PULSAR -->|批量推送| CONSUMER
    CONSUMER --> MYSQL
    JOB --> REDIS
    JOB --> PULSAR
    CTRL -.指标.-> PROM
```

### 点赞链路时序

```mermaid
sequenceDiagram
    participant U as 前端
    participant C as ThumbController
    participant R as Redis
    participant P as Pulsar
    participant K as ThumbConsumer
    participant M as MySQL

    U->>U: 乐观更新 UI，350ms 防抖
    U->>C: POST /api/thumb/do { blogId }
    C->>R: 执行 Lua 脚本（校验登录用户 + 写入点赞状态）
    alt 已点赞
        R-->>C: FAIL
        C-->>U: 业务异常「用户已点赞」
    else 成功
        R-->>C: OK
        C->>P: 异步发送 INCR 事件到 thumb-topic
        C-->>U: true
        P->>K: 批量消费（最多 1000 条 / 10s）
        K->>K: 按 (userId, blogId) 合并同批事件
        K->>M: 批量更新 blog.thumbCount + 批量写入 thumb
    end
```

### 后端分层

```
controller  接收请求、参数校验、指标计数（BlogController / ThumbController / UserController）
service     业务逻辑（BlogService / ThumbService / UserService 及其多种实现）
manager     热点缓存管理（CacheManager、HeavyKeeper、TopK）
listener    Pulsar 消费端（ThumbConsumer、ThumbEvent）
job         定时对账补偿（ThumbReconcileJob）
mapper      MyBatis-Plus Mapper 与 XML
model       实体、VO、请求体、枚举
common      统一响应 BaseResponse / ErrorCode / ResultUtils
config      CORS、JSON、Redis、Pulsar 消费策略配置
```

`ThumbService` 提供多种可切换实现：

- `thumbService`（默认，`ThumbServiceMQImpl`）：Redis Lua 预扣减 + Pulsar 异步落库，适合高并发写入。
- `thumbServiceLocalCache`（`ThumbServiceImpl`）：同步事务写 MySQL + Redis，并接入本地热点缓存。
- `ThumbServiceRedisImpl`：Redis 方案变体实现。

---

## 技术选型

### 后端

| 类别 | 技术 | 版本 / 说明 |
| --- | --- | --- |
| 语言与运行时 | Java | 21 |
| 应用框架 | Spring Boot | 3.4.3（Web / Validation / Scheduling） |
| ORM | MyBatis-Plus | 3.5.10.1，复杂统计 SQL 写在 XML |
| 数据库 | MySQL 8.x | 表 `blog`、`thumb`、`user`，`thumb(userId, blogId)` 唯一索引防重 |
| 缓存与会话 | Redis + Jedis + Spring Session Data Redis | 点赞 Hash、热点 Key、分布式 Session |
| 本地缓存 | Caffeine | 3.1.8，热点 Key 本地缓存 5 分钟 |
| 消息队列 | Apache Pulsar | Spring Pulsar，批量消费、退避重试、死信队列 |
| 热 Key 检测 | HeavyKeeper + TopK | 内置实现，监控 Top 100 热点 Key |
| 接口文档 | Knife4j（OpenAPI 3） | 4.4.0，`/api/doc.html` |
| 工具库 | Hutool、Lombok | Bean 拷贝、工具方法、简化样板代码 |
| 监控 | Spring Boot Actuator + Micrometer + Prometheus | 暴露 `/api/actuator/prometheus` |

### 前端

| 类别 | 技术 | 版本 / 说明 |
| --- | --- | --- |
| 框架 | Vue 3 | `3.5.x`，`<script setup>` + TypeScript |
| 构建 | Vite | `5.4.x`，开发代理 `/api` 到 8080 |
| 状态管理 | Pinia | `2.2.x`，用户 / 博客 / 点赞三个 store |
| 路由 | Vue Router | `4.4.x`，嵌套路由实现详情弹窗 |
| 样式 | Tailwind CSS | `3.4.x`，暖纸底色 + 墨色衬线标题 + 赭红强调色 |
| HTTP | axios | `1.7.x`，统一响应解包与 401 拦截 |
| 类型检查 | vue-tsc / TypeScript | `~5.6.3` |

---

## 目录结构

```
upvoteSystem/
├── README.md
├── LICENSE                        MIT 许可证
├── pom.xml                        Maven 配置（Java 21 / Spring Boot 3.4.3）
├── mvnw / mvnw.cmd                Maven Wrapper
├── prometheus.yml                 Prometheus 采集配置
├── docker-compose.yml             本地依赖：MySQL / Redis / Pulsar
├── .env.example                   Compose 密码与端口默认值模板
├── deploy/
│   ├── nginx/upvote.conf          Nginx 静态托管 + 反向代理 + 负载均衡
│   └── mysql/init.sql             建表脚本（容器首次启动自动执行）
├── docs/
│   ├── screenshots/               README 展示用界面截图
│   ├── benchmark/                 JMeter 聚合报告与结果树截图
│   └── observability/             监控面板与告警通知截图
├── scripts/benchmark.mjs          只读接口压测脚本（Node 原生 http）
├── src/main/java/com/wj/upvotesystem/
│   ├── UpvoteSystemApplication.java
│   ├── controller/                Blog / Thumb / User 接口
│   ├── service/                   Service 接口及实现（MQ / Redis / 本地缓存）
│   ├── manager/cache/             CacheManager、HeavyKeeper、TopK
│   ├── listener/thumb/msg/        ThumbConsumer、ThumbEvent
│   ├── job/                       ThumbReconcileJob 对账任务
│   ├── mapper/                    MyBatis-Plus Mapper
│   ├── model/                     实体 / VO / 请求体 / 枚举
│   ├── common/                    统一响应与错误码
│   ├── config/                    CORS / Redis / Pulsar 配置
│   ├── constant/                  常量与 Redis Lua 脚本
│   └── util/                      Redis Key 工具
├── src/main/resources/
│   ├── application.example.yaml   配置模板（复制为本地 application.yaml 使用）
│   ├── logback.xml
│   └── com/wj/upvotesystem/mapper/ Mapper XML
└── frontend/
    ├── package.json
    ├── vite.config.ts             /api 代理配置
    ├── tailwind.config.js         设计令牌（颜色、字体、阴影）
    ├── index.html
    ├── public/photos/             封面图与 800px 小图
    └── src/
        ├── App.vue                顶栏、页脚与全局弹层挂载
        ├── views/                 BlogListPage、BlogDetailModal
        ├── components/            BlogCard、VirtualBlogGrid、ThumbButton、
        │                          LoginBadge、LoginModal、ApiLoader、ToastHost
        ├── stores/                user、blog、thumb
        ├── composables/           toast、useVisitHistory
        ├── api/                   http、blog、thumb、user、types
        ├── router/                路由配置
        ├── utils/                 日期与文本格式化
        └── style.css              基础样式、动画与组件类
```

---

## 快速开始

### 环境要求

- JDK 21、Maven 3.9+（可直接用仓库自带的 `./mvnw`）
- Node.js 18+（推荐 20+）与 npm
- MySQL 8.x
- Redis 7.x
- Apache Pulsar 3.x / 4.x（本地可用 `bin/pulsar standalone` 启动单机模式）
- 可选：Docker 与 Docker Compose（用于一键启动以下依赖）

### 0. 可选：Docker Compose 一键启动依赖（克隆后推荐）

`docker-compose.yml` 只负责启动 **MySQL 8.4、Redis 7、Pulsar 3.3.1** 三个中间件，后端和前端仍在宿主机本地运行，方便改代码调试。

```bash
cd upvoteSystem
cp .env.example .env       # 可选：按需修改密码或端口；不复制则使用文件内的默认占位值
docker compose up -d          # 后台启动三个容器（Pulsar 首次启动约需几十秒）
docker compose ps             # 查看状态，等待 MySQL / Redis healthy
docker compose logs -f pulsar # 如需查看 Pulsar 启动日志
```

常用管理命令：

```bash
docker compose down           # 停止并移除容器，命名数据卷中的数据保留
docker compose down -v        # 连同数据卷一起删除（会清空数据库，谨慎使用）
```

默认值均为本地开发占位值，可通过 `.env` 或系统环境变量覆盖：

| 服务 | 地址 | 默认账号 / 密码 |
| --- | --- | --- |
| MySQL 8.4 | `localhost:3306`，数据库 `upvote_system` | `root` / `devroot` |
| Redis 7 | `localhost:6379` | 密码 `devredis` |
| Pulsar 3.3.1 | `localhost:6650`（管理端口 `8081`） | 无 |

MySQL 首次启动会自动执行 `deploy/mysql/init.sql` 建表（仅在数据卷为空时执行一次），因此使用 Compose 时可跳过下面的“1. 初始化数据库”，直接进入配置步骤；不使用 Docker 时请按下节手动初始化。

> 端口冲突：如果本机已安装 MySQL（3306）、Redis（6379）或 Pulsar（6650 / 8081），请先停掉本机对应服务，或在 `.env` 中修改映射到宿主机的端口，并同步更新本地 `application.yaml`。

### 1. 初始化数据库

```sql
CREATE DATABASE IF NOT EXISTS upvote_system DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE upvote_system;

CREATE TABLE IF NOT EXISTS `user` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `username` varchar(128) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

CREATE TABLE IF NOT EXISTS `blog` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `userId` bigint NOT NULL,
  `title` varchar(512) DEFAULT NULL COMMENT '标题',
  `coverImg` varchar(1024) DEFAULT NULL COMMENT '封面',
  `content` text NOT NULL COMMENT '内容',
  `thumbCount` int NOT NULL DEFAULT '0' COMMENT '点赞数',
  `createTime` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updateTime` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_userId` (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='博客表';

CREATE TABLE IF NOT EXISTS `thumb` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `userId` bigint NOT NULL,
  `blogId` bigint NOT NULL,
  `createTime` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_userId_blogId` (`userId`,`blogId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='点赞表';
```

> 完整脚本见 `deploy/mysql/init.sql`。初始化后请自行插入至少一条 `user` 和若干 `blog` 数据用于登录与浏览；封面图可放在 `frontend/public/photos/` 下并在 `coverImg` 中填写 `/photos/xx.jpg`。

### 2. 配置中间件连接

仓库不包含本地配置文件，请复制模板后按自己的环境填写：

```bash
cp src/main/resources/application.example.yaml src/main/resources/application.yaml
```

按实际环境填写 MySQL（地址、库名、账号、密码）、Redis（地址、端口、密码）与 Pulsar（服务地址）连接信息。使用 Compose 默认值时，数据库地址为 `jdbc:mysql://localhost:3306/upvote_system`，数据库密码 `devroot`，Redis 密码 `devredis`。`application.yaml` 已加入 `.gitignore`，不会被提交到仓库；生产环境建议通过环境变量或外部配置中心注入敏感信息。

### 3. 启动后端

```bash
# 确保 Redis、Pulsar（standalone）与 MySQL 已启动
./mvnw spring-boot:run
# 或先打包再运行
./mvnw clean package -DskipTests
java -jar target/upvoteSystem-0.0.1-SNAPSHOT.jar
```

后端默认监听 `http://localhost:8080`，Servlet 路径前缀为 `/api`。接口文档地址：`http://localhost:8080/api/doc.html`。

### 4. 启动前端（开发模式）

```bash
cd frontend
npm install
npm run dev
# 访问 http://localhost:5173
```

Vite 会把 `/api` 代理到 `http://localhost:8080`。如要直连后端，可参考 `frontend/.env.example` 创建 `.env.local` 并设置 `VITE_API_BASE_URL`。

常用脚本：

```bash
npm run typecheck   # vue-tsc 类型检查
npm run build       # 构建到 frontend/dist
npm run gen:api     # 后端运行时生成 OpenAPI 类型（需后端已启动）
```

### 5. 生产构建与 Nginx 部署

```bash
cd frontend && npm run build
```

Nginx 配置见 `deploy/nginx/upvote.conf`，默认将 `frontend/dist` 托管在 `http://localhost:8088`，并把 `/api/` 代理到 `127.0.0.1:8080`。多实例部署时在 `upstream thumb_backend` 中追加后端节点即可（Session 存储在 Redis 中，无需会话粘滞）。

---

## 接口一览

统一前缀 `/api`，响应结构为 `{ "code": 0, "data": ..., "message": "ok" }`，`code === 0` 表示成功。

| 功能 | 方法 | 路径 | 说明 |
| --- | --- | --- | --- |
| 用户登录 | GET | `/api/user/login?userId={id}` | 写入 Session，返回用户信息 |
| 获取当前登录用户 | GET | `/api/user/get/login` | 未登录时 `data` 为 `null` |
| 文章列表 | GET | `/api/blog/list` | 返回 `BlogVO` 列表，含当前用户是否已赞 `hasThumb` |
| 文章详情 | GET | `/api/blog/get?blogId={id}` | 返回单篇文章 `BlogVO` |
| 点赞 | POST | `/api/thumb/do` | 请求体 `{ "blogId": 12 }` |
| 取消点赞 | POST | `/api/thumb/undo` | 请求体 `{ "blogId": 12 }` |

---

## 压测结果（本地开发环境）

测试环境：Apple M1 Pro（10 核）/ 32 GB 内存 / macOS；后端单实例 JVM 与本地 MySQL、Redis 均在同一台机器，客户端与服务端通过回环网络通信。压测脚本为 `scripts/benchmark.mjs`（Node 原生 `http`，keep-alive，无第三方依赖）。

```bash
node scripts/benchmark.mjs http://localhost:8080/api/blog/list 8 50
```

连续 3 轮取中位结果：

| 接口 | 并发 | 时长 | 总请求数 | 失败数 | 吞吐 | p50 | p95 | p99 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `GET /api/blog/list` | 50 | 8s | 15,596 | 0 | ≈ 2,225 req/s | 22.3 ms | 31.2 ms | 38.4 ms |

说明：被测接口为匿名只读列表接口，示例库仅 8 篇文章，客户端与服务端同机，结果用于说明当前实现的本机吞吐基线，**不代表生产环境容量**；点赞写链路（Redis Lua + Pulsar 异步落库）未包含在本次只读压测中。

另一组 JMeter 全链路压测见上方「运行观测与压测速览」：5010 线程 × 10 循环，共 300,600 个请求（登录 / 点赞 / 取消点赞各 100,200），总体平均 1696ms、吞吐约 2150 req/s。该组数据包含登录与点赞写链路，和上面的只读基线口径不同；另外 JMeter 断言只校验 HTTP 状态码 200，业务码错误（如并发下重复点赞返回 `50001 用户已点赞`）不计入「异常 %」。

---

## 关键设计说明

### 点赞幂等与最终一致性

- 点赞/取消先用 Redis Lua 脚本原子校验并写入用户点赞 Hash，避免并发重复点赞。
- 成功后向 Pulsar `thumb-topic` 发送 `INCR` / `DECR` 事件，接口立即返回，不阻塞在数据库写入上。
- `ThumbConsumer` 批量消费并按 `(userId, blogId)` 合并同一批次内的事件（奇数条取最后一条，偶数条相互抵消），再批量更新 `blog.thumbCount` 与 `thumb` 表。
- 消费端配置 NACK 退避（1s 起、×2、上限 60s）、ACK 超时退避（5s 起、×3、上限 300s）、最多重投 3 次后进入 `thumb-dlq-topic` 死信队列。
- `ThumbReconcileJob` 每天凌晨 2 点扫描 Redis 中的用户点赞记录，与 MySQL `thumb` 表比对差异并重发补偿事件。

### 前端体验

- **乐观更新 + 防抖**：`stores/thumb.ts` 点击即更新 UI，350ms 内的连续点击合并为一次请求；失败回滚并提示。
- **全局状态同步**：列表卡片与详情弹窗共用 `thumbStore`，任意一处点赞另一处实时变化。
- **虚拟滚动**：`VirtualBlogGrid.vue` 按容器宽度计算列数，按行虚拟化只渲染视口上下各 2 行；卡片封面固定 16:9、信息区固定 166px，保证行高可精确计算。
- **阅读导向的视觉设计**：暖纸底色、墨色衬线标题、低饱和赭红点缀；去掉渐变光晕、眉标与角标等装饰，照片完整呈现，悬停以标题下划线代替图片缩放。

### 监控

- `/api/actuator/health`、`/api/actuator/prometheus` 暴露健康与指标端点。
- `ThumbController` 注册 `thumb.success.count` 与 `thumb.failure.count` 两个业务计数器。
- 仓库根目录 `prometheus.yml` 提供抓取 `biz` 后端与 Redis exporter 的示例配置。

补充验证：告警通知渠道测试（Grafana 测试通知，确认通知渠道与消息模板可达；生产环境可对接 Alertmanager 实现基于 Prometheus 告警规则的真实告警），以及 JMeter 登录响应中的 `Set-Cookie: SESSION=...` 验证（Spring Session 将会话 ID 下发给浏览器，后续请求由 HTTP Cookie 管理器自动携带）：

| 告警通知测试 | 登录响应 Set-Cookie 验证 |
| --- | --- |
| ![告警通知测试](docs/observability/alert-notification-test.png) | ![Cookie 传递验证](docs/benchmark/jmeter-result-tree.png) |

---

## 设计取舍与常见问题

- **为什么点赞先写 Redis 再异步落库？** 点赞是高频写操作，接口层只需要原子地校验“是否已赞 / 是否取消”并记录状态，把数据库写入与计数更新交给 Pulsar 消费者批量完成，可以显著降低接口耗时，并把数据库从高频随机写中解放出来。代价是短暂的不一致窗口，由重试、死信队列和每日对账兜底。
- **消息丢失、重复或乱序怎么办？** 发送失败会删除对应的 Redis 点赞记录并记录错误日志；消费端按 `(userId, blogId)` 分组，同一批次内按 `eventTime` 取最新事件，偶数条相互抵消（如连点两次点赞 + 取消）；消费失败按退避策略重投，超过 3 次进入死信主题，等待后续补偿。
- **点赞数漂移怎么处理？** 数据库扣减与消息投递不是同一个事务，极端情况下会缺少记录。`ThumbReconcileJob` 每天凌晨 2 点扫描 Redis 中的用户点赞 Hash，与 MySQL `thumb` 表做差集，把 Redis 有而 MySQL 没有的记录重新投递 `INCR` 事件；数据库侧同时用 `thumb(userId, blogId)` 唯一索引作为最终防线。
- **为什么用 HeavyKeeper + Caffeine 而不是全量本地缓存？** 全量缓存会占用大量本地内存且存在多实例一致性负担；这里先用 HeavyKeeper 统计访问频率找出热点 Key，只把热点放入 Caffeine（5 分钟过期），既减轻 Redis 压力又控制内存。
- **前端为什么给点赞加 350ms 防抖？** 用户快速连点“点赞 / 取消”时只发送最终状态，同时界面立即乐观更新；请求失败会自动回滚到服务端已确认状态，并重新校验登录态。
- **踩坑记录**：Spring 容器里存在多个 `ThumbService` 实现，通过 Bean 名称（`thumbService` / `thumbServiceLocalCache`）区分以避免注入歧义；Pulsar 消费端通过 `ThumbConsumerConfig` 配置 `BatchReceivePolicy`（1000 条 / 10s）与重试策略；修改 `frontend/tailwind.config.js` 后需要重启 Vite 开发服务才能生效。

---

## 后续可扩展方向

- 文章发布、编辑与分类 / 标签管理
- 评论、收藏与用户主页
- 点赞排行榜（结合 TopK / 定时聚合）
- 点赞失败重试的可视化运维面板与告警
- 单元测试与接口集成测试补全

---

## License

本项目基于 [MIT License](LICENSE) 开源。
