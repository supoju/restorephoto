# 英文单上传 / 4K / 顶部导航独立前端与法律复核

## 结论与边界

**GO（仅下列源码快照的前端/法律静态复核 + 指定四项本地组件测试）；不是全站、真实浏览器、后端、生产或付费启用 GO。** 本范围未发现 P0/P1。全站生产放行仍需后端 4K/聚合预算/财务独立 Gate、最终同源构建与部署读回、真实移动端验收。

- 基线 / 当前 HEAD：`e75ea25843b9a225f47a81dfa74d15210832c83a`；候选包含未提交工作区修改，不能以 HEAD 单独标识本次审查对象。
- 已读合同：`control/english-upload-budget-contract.md`、`control/4k-input-policy.md`。最新 4096 统一输入策略覆盖先前 512/1024 说明。
- 仅审查前端相关源码、法律草案及生成链；未审 apps/worker，未访问共享浏览器、凭据、模型 API、生产或执行部署/付费调用。未修改实现或测试。

## 核验结果

| 项目 | 结果与源码证据 |
|---|---|
| 首页一个初始上传入口 | `Home.tsx:17,21`：唯一 hero 英文 Upload an old photo；UploadTool 使用 `pickerPlacement="hero"`。`UploadTool.tsx:1083–1094`：初始不显示 inline picker，原生 file input 为 hidden，另有 CSS 强制隐藏，不显示浏览器本地化原生控件。选图后英文 Change photo。 |
| 独立 Face picker | UploadTool 默认 inline / face，按钮为英文 Upload a photo，选图后 Change photo。此项由源码核对；指定组件测试实际使用 old_photo，不应声称实测了 Face 工作区。 |
| 权利声明 | `UploadTool.tsx:70–71,1129–1138` 保留精确原文 `I confirm I have the right to upload and process this image.`，普通文本邻近提交按钮，按钮用 aria-describedby 关联；移除 rights checkbox / consent 状态及其预提交门槛。 |
| 仅显式提交上传 | `selectFile` 只保存/校验文件、更新预览及隐私事件；不发文件上传。`onSubmit:558–610` 经有效文件、服务状态、quota 核验后才 POST prepare，同时发送 `consent=true`、`resize_consent=true`、`target_long_side=4096`。后续独立 Confirm restoration 才 POST `/api/uploads`。 |
| A/B stale guards / locks | `preparationVersion` 在选图、reset 递增；quota await 后（573）和 prepare await 后（611）均比对 snapshot；prepareLock 同步占用/finally 释放，confirmLock 同步占用/finally 释放。原有 quote resized 且无服务端 consent 时不能直接确认，必须重新 prepare 新 quote。此次仅静态复核，未重跑竞态测试。 |
| 兼容 resize 保护 | `NORMALIZATION_CONSENT_REQUIRED` 与旧 quote 无 consent 的分支仍保留 resize checkbox；它不是被取消的 rights checkbox，也不是正常新 4K 流程预提交门槛。新后端应返回已认可政策的 consent，避免把兼容分支变成常规重复确认。 |
| Quote 可发现性 | `RestorationQuote.tsx:4–13` 在 quote_id 改变时聚焦可聚焦 section（preventScroll），测 header 实际高度并设置 scrollMarginTop=height+16，随后 scrollIntoView(start)。指定测试验证焦点；未验证真实 sticky header 几何。 |
| 顶部导航 | `Header.tsx:65–70` 包含 Tools 两工具、Pricing、Examples、Guides、More→About/FAQ/Contact；原生 details 可无 JS 展开，Escape 关闭。CSS 为主要控件设置至少 44px 高度。仅源码和组件存在性核验，不能替代 320/390 真实 viewport、菜单命中及横向溢出验证。 |
| 4K 披露 | UploadTool、PRODUCT_FACTS、Pricing、pricing FAQ、法律草案均为最长边 4096，只有超过时等比缩小，小图按实际输入、不预放大；不承诺恢复真实 4K 细节。新售前端文案已移除旧 512/1024/固定 2x 承诺；检索残余为素材尺寸、CSS、字节计算等非新售承诺。实际几何与安全解码必须由后端 Gate 证明。 |
| 1 / 4 credits | ToolCreditGuide 在 Home workspace 后、Pricing 套餐前明确列 Face Enhancer=1、Old Photo Restoration=4 credits/photo，并说明成功付费才适用、免费不扣 paid credits。上传区还有对应工具费率，hero 不放积分数字。组件测试验证 Pricing 文案。 |
| 英文日期 | `formatUtc` 显式 `toLocaleString('en-US')`；UpgradePrompt 显式 `toLocaleDateString('en-US')`。函数虽叫 formatUtc，仍按浏览器本地时区显示，此次未变更时区语义。 |
| 英文页面 | 指定测试首页渲染文本无中日韩统一表意字符，隐藏原生控件；源码所查新增控件均英文。不把源码中文注释当页面中文，也不把此测试升级为全站真实浏览器英文扫描。 |

## 法律与财务承诺

- 草案 effective date、freeze 三份日期均为 **2026-12-06**。
- `docs/copy/legal-public-content-freeze.json` 原始文件 SHA-256 精确为 **`5d5fc248f288a97680ed130a7af0e1b0de106fcf77e16b13d24bc4f372362658`**；这是文件字节 hash，不是重序列化 JSON hash。
- generator `--check` exit 0，actual/pinned 均为上述 hash；三份 Markdown 原始字节 hash 与 freeze `source_sha256` 分别一致。
- 相对基线的法律正文变化只涉及新尺寸策略、按继续确认 rights/比例缩小的语义和生效日期；删除旧固定输入/输出限制不是扩大安全承诺，新文案保留不能安全解码/准备则拒绝。
- 隐私披露保留 OpenAI 安全检查、fal.ai 修复、Cloudflare 准备/存储、跨境与 provider retention/training 限制；24 小时共同访问期限、实际清除可能延后、删除不消除账务记录/订阅、敏感图片告知不弱化。
- 财务保留 USD、$5.99/120 与 $9.99/240 自动续费月套餐、期末到期不 rollover、取消续费；$2.99/24 与 $6.99/64 一次性包 12 calendar months；免费成功结果共享每 30 天一次、1/4 credits、成功安全通过并存储才消耗、unknown 仍 hold 且不自动重试；退款非自动批准、法定消费者权利不变。
- 这是与既有冻结文案及最新合同的一致性复核，不是律师法律意见，也未认证后端确实履行上述承诺。

## 实际执行

只执行一个 Jest 文件、四项测试：

```text
cd apps/web
node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --runTestsByPath tests/english-upload-navigation.test.tsx
Test Suites: 1 passed, 1 total
Tests:       4 passed, 4 total
Time:        22.183 s
exit 0
```

另执行只读 `node apps/web/scripts/generate-legal-freeze.mjs --check`：OK，exit 0。未执行全量测试、build、模型质量比较。

### 非阻断观察 / 待验证事项

- P2（测试证据局限）：指定测试有 React `act(...)` 警告，以及 Node punycode/VM Modules 警告，仍全部通过。未改测试。该文件不覆盖真实 Face picker、4096/resize payload 断言、实际滚动距离、移动菜单点击/44px 几何或并发 A/B；上述项的静态核对不等于运行时通过。
- 发布硬 Gate：后端最终协议（包括 spec_version、quote 输出几何与 resize_consent）、4096 输入/输出边界、安全准备、共享 $5/day/$30total 预算与 checkout fail-closed 由独立后端复核负责。父任务如适配协议，受影响前端 hash 和测试需更新后复核。
- 未有本审查的真实移动浏览器/生产证据，不能凭此报告声称线上新候选已发布。旧 Home 已部署版本与当前候选不是同一对象。

## 精确快照

`apps/web/src` 共 64 个文件，按相对路径排序，对每文件顺序拼接 `path UTF-8 + NUL + raw bytes + NUL` 后 SHA-256：

`a702c6de5a352eb4d262566defef469e179e6d6ab94df01b52fcd5b9e3c95cb7`

| 文件 | 原始字节 SHA-256 |
|---|---|
| apps/web/src/pages/Home.tsx | 64a53306f0c4fee7793ca50971b0938f56e4fc951260da9ceeaccf4b593aaf19 |
| apps/web/src/components/UploadTool.tsx | 9e05e9ff93d803586bdcccecbec31cadd3c4bea2f1c80d93c0073ce98a27982f |
| apps/web/src/components/Header.tsx | 9f0752fcdf48711144ba8d4e495918c1f58aed944d878a5e1407ef62fe8e2910 |
| apps/web/src/components/RestorationQuote.tsx | 5f7e1f1e6c55847b35414ddc74f1bfabe7d9a686f10bbee8549f3910b6ac8ee4 |
| apps/web/src/components/ToolCreditGuide.tsx | 86840f2af4af117a7916b3b512f853ecc2ea0a01fd5ce5e7fb6a7bffcc0417ac |
| apps/web/src/pages/Pricing.tsx | 0b89330a8eda6941b80e49c44a2f6a6c88137df7cb5776f05e6d33d28399eaf8 |
| apps/web/src/styles/archival.css | d3f93e2e42e7cee1057cd422697f02b3a04e16ee93f47b33ea2c205b772f13b8 |
| apps/web/tests/english-upload-navigation.test.tsx | ccf35ca09f63ac61c657ca96e5b6bba0c53f3136338a30adf8947f813fe701de |
| apps/web/src/lib/legal-freeze.generated.ts | d300e0735372300b456fa7d342b2daae3d5acaea3438918a0c27a5d2d13a5940 |

仅创建本报告；无实现、测试或其他文件编辑。

[NEEDS_REVIEW]
