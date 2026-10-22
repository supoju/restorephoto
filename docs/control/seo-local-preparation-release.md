# RestorePhoto SEO / 本地照片准备工具：发布授权与验收记录

## 最新授权

Owner hunter 在本轮明确指令：「大内总管，授权上线，部署」。此授权取代本轮先前的仅本地实施限制，允许通过测试后的提交、推送、合并与正式站点部署。

授权范围：本轮两用途页页内上传、本地裁剪旋转工具、共享首屏/同意提示、指定文案清理、必要路由/站点地图/内链。
不包含：套餐/免费额度/模型/生产API/安全配置变更、DNS变更、真实付款、生产模型测试、GSC/IndexNow提交和外部推广。

## 生产基线核对（纠正先前“旧分支未上线”的判断）

Cloudflare实际生产回读：
- Site Worker: restorephoto-site
- 发布前 Deployment ID: 1879da30-6c03-4057-b45f-2c91c8598294
- 发布前 Version ID: 4379980f-5379-40be-a7b1-bdac10467eab，100%
- 基线部署时间: 2026-10-21T07:23:50.568649Z
- 部署消息指定源: 4995bb2a7d719ea855484faa19e59a3dcc9864fa

该4995bb2虽未合入远端main，但已经正式部署。因此本轮保留它的用途页内容/次序、现有六张同尺度脸部细节图及来源清单，避免由main旧代码回退现网。这不是新增真实客户案例，素材来源未改变。

## 回滚点

仅在确认后续没有无关新发布时使用：

```bash
wrangler rollback 4379980f-5379-40be-a7b1-bdac10467eab --config apps/site-worker/wrangler.production.toml --env-file /root/.hermes/.env --message "Rollback SEO local photo preparation release" --yes
```

CLI 4.102.0 的rollback帮助已核对。此操作只回滚站点Worker/关联资产版本，不改生产API、套餐、额度、数据库、DNS或Secrets。源码需用新的revert提交/PR同步，不force-reset main。

## 验收口径

- 真实Chrome测试：本地浏览器编辑/导出像素、EXIF朝向、透明图JPEG白底、触控裁剪、错误恢复、12MP边界及超限拒绝。
- 编辑阶段网络检查独立于AI交接：本地编辑期间无uploads/jobs/POST；用户明确交接后复用现有上传器可能触发空的session/start鉴权引导，但不自动上传照片、不调用prepare/jobs。
- 上传器组件测试覆盖单实例、选图、未勾选权利确认、程序交接先停录；不冒充生产OAuth/真实模型端到端验收。
- Clarity测试覆盖新工具排除、原生文件选择、显式交接、授权撤回、GPC及SDK加载竞态。未以供应商会话录制后台作为本轮可验证证据。
- 首屏检查含CTA命中、Cookie提示自身边界、Got it可点击；桌面1366×768/1440×900、手机390×844/360×640，新旧同意状态。
- 原生手机Safari/iOS、OS强制OOM杀进程以及生产真实模型/付款不在已测范围。

## 可重复本地验证

先运行 `npm run verify`（apps/web）、`npm test`（apps/site-worker）和对应Wrangler dry-run。
构建后启动本地合成API适配器：`node scripts/local-photo-qa-server.mjs`，只监听127.0.0.1:5286；其API返回为明确标记的测试fixture，不代表后端/模型通过。
另一终端依次运行：

```bash
node scripts/photo-preparation-browser-smoke.mjs
ASSERT_FOLD=1 node scripts/photo-first-fold-smoke.mjs
node scripts/photo-editor-stress-smoke.mjs
```

测试素材在scripts/fixtures/local-photo-editor/，为几何色块/透明/EXIF测试图，不作为公开AI效果案例。输出在/tmp/restorephoto-independent-qa/。

发布完成后追加：最终提交/合并版本、真实CI结果、部署时间、Cloudflare版本、现网HTTP/浏览器回读及未验证项。
