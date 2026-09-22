# RestorePhoto 示例与指南上线验收

完成：本人执行，未委派。

- 产品提交：f418567，已推送 origin/main。
- 生产站点 Worker：restorephoto-site。
- 部署版本：1aeb6d60-0c28-4b49-b86b-7dfb84f63d6d。
- 之前版本：e235d098-fc67-47c2-8b40-87aa7096da46。
- 未部署 API Worker；未改支付、定价、服务端模型参数或用户数据；保留工作区已有后端与法律草稿修改。

## 验证结果

- TypeScript、构建、预渲染成功；68个独立Jest测试文件，737条测试通过。
- Site Worker测试53/53通过；dry-run成功。
- 线上HTTP：主页与5个新增页面均200、单H1、自规范canonical、正式域index/follow、JSON-LD可解析、站内链接目标有效。
- sitemap包含14个规范公开URL；新增无尾斜杠路径308并保留查询参数；未知页面404/noindex。
- 线上示例图片与本地文件SHA-256一致；client.js/styles.css/Clarity初始化脚本也与本地构建逐一一致。
- `/api/healthz`正常200。初版QA误用了`/api/health`，该路径得到AUTH_REQUIRED；修正为源码定义的真实健康端点，未放宽鉴权。
- 真浏览器18次检查：6页面×3视口（1366×900、390×844、360×800）。鼠标/触屏拖动、Home/End/方向键通过，无横向溢出，JS异常与console.error均零。
- 初版线上QA在CSS加载前读取布局导致一次假溢出；加上新document时间标记、stylesheet完成、字体与两帧布局就绪后，全矩阵复验通过，未删除溢出断言。
- 浏览器QA无上传、付费或模型任务写入；不等同于重新完成付款验收。

## 内容

首页三组可信前后对比；图片内可拖分隔线。新增：

- https://restorephoto.org/examples/
- https://restorephoto.org/guides/
- https://restorephoto.org/restore-blurry-face-photo/
- https://restorephoto.org/restore-old-family-photos/
- https://restorephoto.org/guides/how-to-scan-old-photos/

新增素材是虚构输入→真实模型输出，页面披露来源和面部重建限制。保留原单人像。本次不承诺索引、排名或流量增长；未重新启动GSC验证。
