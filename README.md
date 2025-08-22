# 膳食经费管理系统（MonoRepo）

生产级演示架构：NestJS + Prisma(PostgreSQL) + Vue3(三端) + Docker/Nginx + Redis(BullMQ 预留)。内置 RBAC、JWT、审计日志、统一返回、Swagger、最小 E2E。

## 一键本地启动（5 步内）

1) 复制环境变量并安装依赖

- `cp .env.example .env`
- `pnpm i`

2) 启动基础设施 + 构建并启动服务

- `docker compose up -d`
  - 首次启动会：安装 API 依赖、Prisma 迁移、种子数据、构建前端并由 Nginx 反代暴露。

3) 访问入口

- 学校端：`http://localhost/school`
- 教育局端：`http://localhost/bureau`
- 供应商端：`http://localhost/supplier`
- Swagger：`http://localhost/api/docs`

4) 登录账户（默认）

- 学校：`s1admin / 123456`
- 教育局：`bureau / 123456`
- 供应商：`v1 / 123456`

5) 最小 E2E 路径（种子数据已准备）

- 学校端登录 → 采购下单（选择公库商品并提交）→ 入库审核页面输入“种子入库单ID”（见下）→ 审核成功生成凭证 → 打开 Swagger 查询试算平衡表 `GET /api/v1/school/fin/ledgers/trial-balance?period=YYYY-MM`。
- 教育局端登录 → 驾驶舱可见“总采购额/就餐人次/人均餐费”。
- 供应商端登录 → 在“商品报价”页对 `item-1` 提交报价。

提示：`pnpm -w e2e` 可运行 Playwright 最小端到端用例（需服务已启动）。

> 种子脚本会在容器日志打印入库单ID：`Seed InventoryReceipt ID: <id>`。可通过 `docker compose logs api | grep 'Seed InventoryReceipt ID'` 查看。

## 目录结构（精简）

- `apps/api`：NestJS + Prisma 后端
  - `src/common`：统一返回/异常、审计中间件、RBAC 守卫
  - `src/auth`：登录、JWT 策略
  - `src/modules/school|bureau|supplier`：三端模块与接口
  - `prisma/schema.prisma`：完整数据模型与索引
  - `prisma/seed.ts`：A/S1/S2/V1 基础档案 + 10 个商品 + 报价 + 入库单
- `apps/web-school`：学校端（采购下单、入库审核）
- `apps/web-bureau`：教育局端（驾驶舱 ECharts）
- `apps/web-supplier`：供应商端（报价）
- `e2e/`：Playwright E2E 配置与用例
- `docker-compose.yml`：Postgres+Redis+API+三前端+Nginx 一键启动
- `nginx.conf`：反向代理 `/api` 与前端路由 `/school|/bureau|/supplier`
- `scripts/db-backup.sh|db-restore.sh`：数据库备份/恢复

完整树请见仓库内容。

## API 设计与统一返回

- 前缀：`/api/v1`；统一响应体：`{ code, message, data, requestId }`
- 关键接口（均已实现）：
  - `POST /api/v1/auth/login`
  - `GET /api/v1/school/procurement/items?source=pool|local&keyword=`
  - `POST /api/v1/school/procurement/orders`
  - `POST /api/v1/school/inventory/receipts/:id/approve`
  - `GET /api/v1/school/fin/ledgers/trial-balance?period=2025-08`
  - `GET /api/v1/bureau/analytics/overview?schoolId=&from=&to=`
  - `POST /api/v1/supplier/quotations/:itemId`
- Swagger：`/api/docs`；静态 `apps/api/openapi.json` 亦包含关键路径。

## 权限/审计/安全

- 认证：JWT；密码哈希：argon2；CORS/Helmet/速率限制配置。
- 鉴权：RBAC 菜单/按钮级（示例权限 key 已内置），教育局端示例跨校统计。
- 审计：中间件将 userId/IP/UA/耗时/状态落库 `AuditLog`。

## 财务/业务规则（MVP 完成）

- 入库单审核自动生成凭证（借：`1401` 库存物资；贷：`2202` 应付），记入当前开放期间。
- 试算平衡表：聚合凭证分录科目借贷发生额。
- 成本核算（已实现）：两种成本法可选（组织 `Org.costMethod`）：
  - 移动加权平均（WMA）：按期初加权与入库更新 `ItemAverageCost`，出库按均价计价并扣减数量。
  - 先进先出（FIFO）：维护 `InventoryCostLayer` 批次，出库按入库先后扣减。
- 审批流（已实现）：通用工作流接口 `/api/v1/workflows/:entity/:entityId/(submit|approve|reject)`，订单/出入库创建即挂载流程实例。
- 导入/导出（已实现）：
  - 导入：`POST /api/v1/school/inventory/import`（CSV：`itemId,quantity,unitCost`）。
  - 导出：`GET /api/v1/school/inventory/stats/export?format=csv|xlsx`。
- 报表异步（已实现）：BullMQ 生成公示 PDF/Excel；前端点击生成并轮询，结果以附件形式下载。

## 开发命令

- 根目录运行：
  - `pnpm dev` 本地开发（需本地起 Postgres/Redis 或用 docker compose）
  - `pnpm build` 构建所有包
  - `docker compose up -d` 一键容器化启动
- 后端：
  - `pnpm --filter api prisma:migrate` 迁移
  - `pnpm --filter api seed` 种子
  - `pnpm --filter api test` 单元测试（Jest）
- 前端：
  - `pnpm --filter web-school dev` / `build` 等

## 备份

- 备份：`bash scripts/db-backup.sh backup.sql`
- 恢复：`bash scripts/db-restore.sh backup.sql`

## 注意

- 为便于演示，接口与前端仅覆盖最小可验证链路，其他模块已在数据模型中铺设，可逐步扩展。
- 如果你在公司/CI 环境部署，请务必更换 `JWT_SECRET`、设置持久化卷，并配置 HTTPS 与 CSRF 策略。
