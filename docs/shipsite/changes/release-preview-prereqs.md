# 发布与右侧预览验收：阻塞备注

状态：阻塞。仅依据仓库快照定位配置；未取得 Cloudflare 当前记录，也未核验 Shipsite 右侧预览或运行时隔离。本文仅记录缺口，不是变更交付或验收通过的依据。

## 仓库入口与证据边界

- `.github/workflows/staging-cd.yml` 在 PR、推送到 `main` 或手动触发时运行验证；部署仅在非 PR 且 ref 为 `main` 时进入 `staging` 环境。工作流上传 `apps/web/dist-static`，但未声明生产部署或 Shipsite 右侧预览接入。
- `apps/site-worker/wrangler.production.toml` 声明前端 `restorephoto-site`、`restorephoto.org` 及其 `www` 域名、预渲染产物 `apps/web/dist-static`，并绑定生产 API Worker。`apps/worker/wrangler.production.toml` 声明后端 `restorephoto-api` 及生产 D1、R2、队列等绑定。两份生产配置均声明 `preview_urls = false`；这些是仓库配置，不是 Cloudflare 当前状态回读。
- `apps/site-worker/wrangler.toml` 与 `apps/worker/wrangler.toml` 声明独立的 staging Worker 和资源。staging 站点仍绑定 staging API，不等同于本次要求的纯静态预览。
- `control/github-auto-deploy.md` 记录原生 Cloudflare Workers Builds 曾连接 GitHub `supoju/restorephoto`，前后端各有生产触发器及不同路径过滤，文档记载的生产分支为 `feat/home-restoration-subscriptions`，且当时未创建预览触发器。文档及其历史推送记录只作线索，不能证明当前触发器、分支或部署。任务固定 Base SHA `974bf76990604edc39f6361fb5be5b1dc8230b1f` 仅标识所读快照；它与文档所述分支均不是已核实的生产基线。
- `apps/web/package.json` 的 `preview` 指向 `apps/web/scripts/preview.mjs`：该本地入口提供静态资源，同时加载 `dist/server.cjs` 做服务端渲染，并非纯静态托管。`apps/web/scripts/product-preview.mjs` 对 `/api/public-catalog` 使用本地 Worker，对其他 `/api/*` 转发匿名 GET/HEAD 到 `restorephoto.org`；只读不等于隔离，不可用作本次预览。`apps/web/tests/preview-ops-resources.test.ts` 仅覆盖本地静态运营文件的 HTTP 响应，不证明右侧接入或生产隔离。

## Shipsite 需补齐的实时证据

| 生产 Worker | 当前生产构建分支 | 最近生产构建 | 最近生产部署及当前生效版本 | GitHub 核对 |
| --- | --- | --- | --- | --- |
| 前端 `restorephoto-site` | 缺：当前 GitHub 连接和生产触发器的分支、路径过滤 | 缺：构建 ID、结果、触发来源、分支及完整提交 SHA | 缺：部署 ID、版本 ID、对应的完整提交 SHA，以及与构建的关联 | 缺：对应 GitHub 分支、当前 HEAD 和构建/部署提交在该分支上的核对结果 |
| 后端 `restorephoto-api` | 缺：当前 GitHub 连接和生产触发器的分支、路径过滤 | 缺：构建 ID、结果、触发来源、分支及完整提交 SHA | 缺：部署 ID、版本 ID、对应的完整提交 SHA，以及与构建的关联 | 缺：对应 GitHub 分支、当前 HEAD 和构建/部署提交在该分支上的核对结果 |

若部署记录本身不显示 SHA，须用部署/生效版本 ID 与构建日志中的版本 ID 关联，再回溯到构建提交。不能用 `main`、文档所述分支、固定 Base SHA 或旧构建代填；若两侧分支或提交关系无法解释，继续阻塞，不选基线。

## 右侧接入与隔离缺口

- Shipsite 需证明右侧仅显示一个预览入口，并提供右侧实际显示的证据及入口与本次独立变更分支、构建记录和完整提交 SHA 的映射。旧固定地址（含 `568369d5`）、直链可访问和仓库测试均不能替代右侧实测。后续合并前，还需实测右侧预览可见验收文案而正式站不可见，并停在审核。
- Shipsite 需提供静态产物和运行时隔离证据：预览只提供静态页面，不携带生产配置、凭据或资源绑定，阻断预览端和浏览器对生产 API 与生产资源的访问。需以实际服务配置、产物检查及非破坏性的阻断验证证明，不能以只读代理、仓库测试或 staging 配置替代；验证不得向生产发起测试请求或触发业务操作。若现有隔离不足，先说明所需变更并等待确认，不在本任务调整隔离方案。

## 停止条件

证据未齐时，不建立验收分支，不生成验收文案提交，不推送，不发布预览，不触发部署，不发起或重复合并。生产目标仍为 `restorephoto.org`；不改部署设置、工作流、应用代码或资源隔离。历史差异如需核对，单独记录，不重新合并，不计入本次验收。
