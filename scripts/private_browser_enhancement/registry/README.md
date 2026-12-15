# 私有浏览器实验：权重登记和准入

`candidates.json` 是候选台账，不是下载列表。`sources` 的链接用于定位证据，`reviewed: false` 表示没有取得可供本次审阅的正文；不能把链接、仓库名、发布标签或许可证徽章当成授权结论。当前仓库快照没有截图、模型卡正文、发布资产、权重许可或实际运行时发行包。所有待核条目均禁用，白名单为空。未测不等于不支持，未核准不等于已知禁止。

## 调用

实验加载器从私有工作目录读取 JSON，向 `index.mjs` 传入解析后的对象。不要将目录复制到站点静态资源，也不要从访客请求构造清单。

```js
import {availableCandidates, resolveCandidate, verifyLocalModel} from './index.mjs';

// registry 是可信的本地 candidates.json；readLocalFile 由私有实验提供。
for (const entry of availableCandidates(registry)) {
  const local = await readLocalFile(entry.file);
  const verified = await verifyLocalModel(registry, entry.id, local);
  // 仅使用 verified.bytes 创建会话，不能再按路径重新读取。
}
const hd = resolveCandidate(registry, 'hd-realesrgan-x4plus');
if (!hd.enabled) console.info(hd.reason);
```

按候选独立判定，不把高清失败作为轻量或普通缩放的前置条件。普通缩放不需要权重，不登记为人脸修复。禁用项不读取本地文件，不请求下载，不回退到正式服务或付费接口。`proposedIO` 仅为待验证假设，加载器不得据此执行。

## 准入记录

1. 对轻量版先取得指定模型卡及固定修订，复核原作者、原始权重和转换者的发布记录。保留两层署名和适用许可全文的出处。提取该文件的模型卡 SHA-256，与实际字节核对；不能用本地计算值替代发布方声明。对高清替代则先核对原始发布权重及派生权；若自行导出，记录输入摘要、工具及依赖版本、命令、变更说明和导出摘要。原始 PTH 与导出 ONNX 是不同产物。
2. 对每个许可对象记录具体条款、适用文件、固定证据链接及署名义务。`commercialUse` 和 `redistribution` 仅接受 `allowed`、`denied` 或 `unknown`；只有两项均明确为 `allowed` 才通过。`attribution` 填写实际要求，若无要求也要有经核实的明确说明。未核实、缺失或仅有代码许可均不得放行。高通编译包需要对应下载协议及目标运行时许可，不能套用上游许可。
3. 记录实际运行时版本、发行包摘要、第三方声明及离线转换工具许可。人脸流程须拆分检测、关键点、对齐、修复、解析和回贴，逐一核准实际使用项。当前加载器仅支持自包含的整照 ONNX；不能通过切换开关启用多模型人脸流程。
4. 审阅后为具体候选填写 `original` 和 `artifact` 的固定版本、文件、证据引用及转换文件的 `sha256`，将实际产物证据纳入派生许可，补全 `credit`、依赖和授权结论。只有取得证据后才将对应来源与依赖置为已核实。验证输入输出名称、色序、布局、精度、归一化、倍率、分块和裁边规则。
5. 清空该项已解决的 `blockers`，设置 `enabled: true`，在 `allowlist[id]` 中登记和 `artifact` 相同的 `file`、`version`、`sha256`，以及 `selfContained: true` 和经验证的 `io`（`verified`、`input`、`output`、`layout`、`dtype`、`colorOrder`、`normalization`、`scale` 及实际分块参数）。同时经代码审阅将该 ID 和小写 SHA-256 加入 `index.mjs` 的 `reviewedPins`。不能只修改 JSON 的开关。权重字节不提交到仓库。
