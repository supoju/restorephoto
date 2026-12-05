# RestorePhoto 改版发布结果

## 当前唯一状态
**已正式部署，公开页面/工具改版与后端上线；新收款保持暂停，等待Owner确认正式模型消费预算。**

- 产品源码commit：`e69b4e99014cf9a0e2066545aca7f5a07c1b6156`，已推送私有仓库分支 `feat/home-restoration-subscriptions`。
- API：`ce81a5ea-35cb-4382-8c5e-a9f7987d0032`，Cloudflare读回100%。
- Site：`1993872c-ad71-42f5-be93-93933a7c4099`，Cloudflare读回100%。
- 正式域：https://restorephoto.org/；套餐：https://restorephoto.org/pricing/。
- 本文件/evidence后续提交仅记录发布回执，不改变上述产品源码。

## 线上实证
- sitemap16个URL：均200、最终URL等于loc、单H1、self-canonical一致。
- 新主页为old_photo，单突出上传按钮、无模式radio、3组匹配示例。390手机无横溢出，6张示例加载成功；正式站经Tools实际进入独立Face页面（1个文件输入、无radio）。
- 新价格页：Free＋Family/Archive月付、下方Small/Album一次性。浏览器4个购买按钮均禁用；API checkout_available=false；匿名直接POST checkout返回503 NEW_CHECKOUT_PAUSED，未创建结账或付款。
- API provider_submit_paused=false，保留原本累计/每日$1的本地预估调用保护，未增加供应商消费权限。
- 12个公开示例WebP逐个线上SHA与Git commit精确匹配；JS/CSS正确MIME，max-age=0/must-revalidate；真实页面error/rejection捕获为空。
- robots/sitemap/llms200，未知页面hard404/noindex，www重定向保留path/query。DNS、邮箱与既有索引边界不变。
- D1迁移0013/14/15均应用；读回jobs4/quotes4保持，registry12→16，4个新Price/金额/积分/周期正确，foreign_key_check为空。
- 首次上传触及Free Worker64变量限制而被拒绝，已清除5个源码不消费的历史Price文本绑定、保留Stripe目录/财务历史。当前API变量总数63；未升级任何付费平台套餐。

## 验收证据
- frontend全量822/822，90suites；backend全量441/441及3组PythonSQLite；site53/53；法律4/4；API/site dry-run通过。
- 前端换图竞态与后端终态invoice竞态均先保留真实RED，修复后由独立审查GO；后端去除fence的副本0/2通过，证明回归能发现复活。
- 公开Price已远端逐项GET验证，Portal允许账期结束取消；这不是付款E2E。
- 完整回执：production-receipt.json、production-http-smoke.json、production-browser-*.json；浏览器截图在 docs/qa/home-refresh/browser/production-*。

## 未完成且不得冒充已完成
- Owner尚未选择正式运营预算。付费激活须按 control/paid-activation-gate.md 校准预算和attempt上限，再独立验收、打开新收款。
- 真实Google登录→免费修复→生产Queue→下载的完整Owner验收未执行；本轮实际fal素材生成/修复与本地合成HTTP旅程是分别记录的证据。
- 真实刷卡、付款发额度、续费、退款/重订阅平台全链路未由Owner执行。运行时restricted key读取权限也不能由中央env的不同key冒充已证实。
- 未恢复任何外链或其他Hermes定时工作；本次临时本地QA服务器收尾后停止。
