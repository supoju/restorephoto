# 旧照片修复指南审阅

- 变更：`strat-2026-12-02-eba38696`
- 审阅范围：固定基准 `7b18be8c6955bc24013dd5153fbb84661f5ca11e` 的仓库快照；结论仅针对所提供的源码。
- 总结：通过。无需修改页面或 SEO 源码。

| 审阅项 | 结论 | 源码证据 |
| --- | --- | --- |
| 单一 URL | 通过 | `growth-content.ts` 只有一条该指南的页面定义，canonical 为 `https://restorephoto.org/guides/how-to-restore-old-photos/`。`Growth.tsx` 的指南入口使用同一路径；站点 Worker 将无尾斜杠和 `index.html` 形式通过 308 重定向到该路径，不单独提供页面。静态和 Worker 生成的 sitemap 源码均只列出一个该指南 URL。`growth-pages.test.tsx` 的断言也要求匹配该指南标记的注册路由只有一条。 |
| 标题、H1 和关键词 | 通过 | `growth-content.ts` 定义标题 `How to Restore Old Photos \| RestorePhoto` 和 H1 `How to Restore Old Photos`；`Growth.tsx` 渲染 H1 和正文。正文包含 `restore old photos`、`restore old photos online free` 和 `ai restore old photos`。 |
| 修复流程 | 通过 | 正文依次说明保护并数字化原件、保留未改动的数字母版并另存工作副本、按问题选择人脸增强或用单独的编辑器或专业服务做整图修复，最后与未改原图以相同缩放比例对比，再另存结果而不覆盖母版。 |
| AI 局限 | 通过 | 正文明示 `AI cannot reconstruct detail that is already lost.`，并说明看起来更清晰的特征可能只是合理推测，不是找回的细节。 |
| 转化、定价和相关内链 | 通过 | 正文引导有免费额度的读者前往首页上传工具 `/#restore-photo`，先修复一张照片；用完免费额度后指向 `/pricing/`。正文还链接到扫描指南 `/guides/how-to-scan-old-photos/`、家庭照片页 `/restore-old-family-photos/` 和模糊人脸页 `/restore-blurry-face-photo/`。 |
| `lastmod` | 通过 | `apps/web/public/sitemap.xml` 和 `apps/site-worker/src/index.js` 的动态 sitemap 均为该规范 URL 设置 `2026-12-02`，与本次实质性指南内容更新的记录日期一致；动态 sitemap 仍受原有公开索引开关控制。 |
