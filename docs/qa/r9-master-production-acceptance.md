# R9 主控生产增量验收

日期：2026-09-09 UTC。权威授权：docs/control/owner-product-reset-2026-09-09.md 顶部。结论：本轮产品/OAuth/SEO增量已正式部署并通过主控线上匿名验收；真人Google成功登录尚待hunter，不将其伪报为已通过。

## 独立QA与真实发布
- 独立QA t_207a932d / run368 完成，本地GO；报告r9-final-independent-qa-r2.md。
- 主控亲跑OAuth alias56/56，逐一验证158源码/配置/测试/素材hash相同；原两项P1已关闭。
- Worker189/189+SQLite三组、Web48套654/654、site53/53、真实workerd66矩阵与40浏览器组合均有本轮独立QA原始证据。子集不重复相加。
- 唯一生产部署worker：t_78f40261 / run369，suyy-front；PID2674865精确任务cmdline与进程级HERMES_YOLO_MODE=1已核验，未修改全局/profile。
- 发布源码commit：7fcbee9f5d139522201edabdf99bfafc21c8d193。主控git log、origin/main与git ls-remote已证明一致。
- 主控直接调用Cloudflare API回读100%版本（不是只信worker摘要）：API restorephoto-api = 416cdbe2-0291-4b0c-a386-2587bdc25c6b；site restorephoto-site = f92f0fcf-412f-4db9-8ba0-5178ee3d1c07。
- 正式URL：https://restorephoto.org/。API既有payment/provider/Google flags保持；唯一批准索引变化是site public_indexing false→true。workers.dev及preview_urls继续禁用。

## 主控亲跑线上证据
使用/root/.hermes/cache/r9-master-live.py直连正式域，而非旧SSR：14 HTTP检查、16已hydrated页面/视口组合通过；Chrome390×844与1280×900；无pageerror。

- 八个公开页直接200，canonical为直接终点，初始HTML/水合后index,follow；sitemap精确八页。
- robots声明正确sitemap；llms可访问；账户API返回匿名响应；未知页404/noindex；认证完成页noindex。
- 页面无指定内部词/PLANNED/花园示例残留，无横向溢出；Cookies正文留白断言通过。
- 首页滑杆键盘Home/End真实改变值，图片完成加载；主控直接查看生产手机与桌面截图，无裁切。
- evidence：docs/qa/r9-master-live/report.json、versions.json与18张生产截图。

## 部署worker证据回读
http-report.json为PASS：10页面、5跳转、19资产与本地hash一致、4匿名API、5OAuth场景、8 sitemap页、6真实404。browser/report.json记录20路由/视口组合与两套任务：选合成图仅限浏览器本地、不提交；授权门控、滑杆/FAQ点击、导航、Google合法begin及取消后恢复与原页query/fragment保留。

first-pass的失败来自把既有Cloudflare /cdn-cgi/rum POST误归为业务写入；保留原失败证据，QA脚本纠正分类后继续保留禁止业务POST断言。最终报告unsafe_requests=0、pageerror=0，42个Beacon回执均204；主动401/404等控制台信息单列，不称零网络错误。

## 明确边界与唯一真人步骤
- 不冒称真人Google E2E、真实照片生成/下载、真实扣款、搜索已收录或排名效果通过。
- 既有隐私安全来源字段与分析标签没有关闭；Beacon204只证明接收，不证明获客归因报表准确。历史模型request_id缺口不因本次部署而补齐。
- hunter唯一需亲自操作：在https://restorephoto.org/pricing/点击Sign in with Google完成登录，确认回到原站/原页，刷新仍登录，然后退出再重试。密码/OTP/CAPTCHA只由hunter输入。本轮不需要付款或上传客户照片。
- 本轮未外发帖子、未上传客户照片、未触发模型或购买；未接管VNC登录浏览器。
