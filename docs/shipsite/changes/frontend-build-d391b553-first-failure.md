# 前端构建首个失败诊断

- 仓库：`supoju/restorephoto`
- 固定合并提交：`d391b55355287a757e6edf67a52c11fe40626e80`
- 结论：证据不足，首个失败及其根因尚未确认。

## 已查阅的证据与阻塞

本次仅查阅了随任务提供的仓库快照，包括 `.github/workflows/staging-cd.yml`、`.github/workflows/shipsite-check.yml` 和 `apps/web/package.json`。快照没有提供失败运行的 ID、运行尝试编号、作业 ID、日志链接或原始输出。当前会话没有 GitHub Actions 查询或命令执行能力，因此未发起日志查询，也未执行干净检出、`npm ci` 或 `npm run verify`。没有实测的 Node/npm 版本、退出码或可引用的原始错误；不能从静态源码、工作流名称或后续汇总报错推定首个失败。

## 如何补齐证据

1. 优先按完整 SHA 和失败结论查找 Actions 运行：`gh run list --repo supoju/restorephoto --commit d391b55355287a757e6edf67a52c11fe40626e80 --status failure`。核对工作流、运行尝试和失败作业，再读取该次作业的完整日志。记录运行链接、作业链接、步骤名及日志行位置，原样引用首条导致该步骤失败的错误，并保留前后文和退出码；不要将步骤末尾的退出摘要当作根因。若对应的是 `ShipSite Check`，还需核对 `version_id` 对应的封存源码，不能把工作流运行的 GitHub SHA 直接当作被构建源码的 SHA。
2. 如果日志不可读或不足以定位，在临时目录干净检出完整 SHA，用 `git rev-parse HEAD` 核对提交，并确认工作树为空。参照 `Staging CD` 的 `tests-lint-build` 作业，使用 Ubuntu、Node 22 和 Python 3.11，在仓库根目录运行 `python -m pip install -r scripts/requirements-ci.txt`，然后在 `apps/web` 依次运行 `npm ci` 和 `npm run verify`。记录 `node --version`、`npm --version`、步骤的完整输出和各自退出码，日志保存在检出目录之外。若前置步骤失败，不继续运行依赖它的步骤，并明确区分复现环境的阻塞和原 CI 的失败。此复现不运行部署作业。

## 最小修复范围与后续验证

目前没有证据支持指定任何候选修复文件。取得日志或复现输出后，仅为首个已确认失败所需的最小文件范围申请写入；不跳过检查，不重做统计，不改变同意条件或预发布隔离。后续由运行时执行并记录未删减的 `npm ci` 和 `npm run verify`，其中包含法律内容冻结校验、类型检查、构建、预渲染和完整测试；同时完成现有仓库部署检查，包括 API Worker 与 Site Worker 的测试、lint、构建和部署 dry-run。

补丁合并后，先核对正式站部署版本是否同时包含修复和已合并的统计改动，再用浏览器网络记录确认预览不发送统计，以及正式站在满足原有同意条件时不重复加载统计脚本。仅在确认尚未发布且仍需重试时，才重试 `chg_analytics_159d5846`；若同一故障再现，向 Shipsite 报告，不再开修复变更。

本任务仅提交诊断报告，不修改源码、测试、锁文件、工作流或发布配置，不触发发布。
