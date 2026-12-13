# Shipsite 阻塞诊断：法律冻结生成链

- 变更：`chg_ca9892a7384b496f8509`
- 任务：`task_243d869bf49e4351bae1`
- 固定基准：`797bf1b0f85a131cbed4b69cdf33a8b09332b6e4`
- 状态：再次触发约定的停止条件，本轮终止。保留固定基准中的已有前端实现。

## 阻塞原因

依据已有失败诊断及生成链入口的只读分析，本次阻塞是缺少命令执行能力，而非此前的文件读写范围问题。此前已明确纳入以下五个文件：

- `docs/copy/r9-legal/privacy-draft.md`：隐私政策权威稿。
- `docs/copy/scripts/build_legal_public_freeze.py`：Python 冻结生成入口。
- `docs/copy/legal-public-content-freeze.json`：冻结 JSON。
- `apps/web/scripts/generate-legal-freeze.mjs`：Node.js 生成入口及固定哈希。
- `apps/web/src/lib/legal-freeze.generated.ts`：生成的 TypeScript 产物。

纳入这些文件不等于具备运行脚本的能力。当前任务环境不能执行 Python、Node.js 命令，也不能对实际生成的 JSON 文件原始字节计算真实 SHA-256。扩大文件读写范围不能解决这一执行阻塞。

## Shipsite 所需的原生成链执行能力

以下仅记录原流程的环境要求，不是本轮执行记录或重试指令。

1. 能在仓库工作区执行 `python3 docs/copy/scripts/build_legal_public_freeze.py`，按脚本读取隐私政策、服务条款和退款政策三份权威稿，确定性生成冻结 JSON，保持其他法律条款不变。
2. 能读取生成后 JSON 文件的全部原始字节并计算 SHA-256，包括实际空白及末尾换行。不得以草稿哈希、组合输入哈希、重新序列化的内容或既有 TS 常量代替实测值。
3. 能执行 `node apps/web/scripts/generate-legal-freeze.mjs`，按原流程核对固定哈希并生成 TS。实际 JSON 字节哈希与固定值不一致时必须保持失败，不得绕过或放宽校验。
4. 能执行 `node apps/web/scripts/generate-legal-freeze.mjs --check`，重新核对固定哈希及 TS 产物一致性，保留只读检查行为，并取得真实退出状态和诊断输出。

## 尚未验收通过

- 公开隐私政策明确仅可上传自有或获授权照片的要求，以及对应法律冻结 JSON 和 TS 的原流程重建，尚未验收通过。
- 真实 JSON 原始字节 SHA-256、固定哈希检查及生成产物一致性检查，尚未验收通过。
- 已确认隔离环境中的真实登录回跳、浏览器短期保存原图的恢复及用户主动继续流程，尚未验收通过。模拟或受阻不算通过。

## 停止决定

向 Shipsite 报告上述阻塞后，本轮停止。禁止重试失败任务，不另起变更，不创建后续实现任务，不重复分配已有前端或法律文案实现。

本轮仅记录诊断，不修改法律文案、生成物、固定哈希、前端、后台、生产部署设置或统计，不复用旧预览链接。诊断不替代实际修复，不代表功能完成、验收通过或获准发布。
