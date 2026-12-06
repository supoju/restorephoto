# 英文单入口与4K候选：父级前端验收

- 源码基线e75ea25；本轮尚未部署，不能把旧正式站版本当新4K证据。
- 最终全量Jest JSON读回：826/826 tests、91/91 suites、0 fail/skip。直接Jest命令成功；旧隔离npm test超时单独保留，不冒充同一命令成功。
- typecheck/build/prerender17routes通过；法律Python4项与生成器pin通过，JSON SHA5d5fc248f288a97680ed130a7af0e1b0de106fcf77e16b13d24bc4f372362658，日期2026-12-06。
- 独立前端法律报告限定范围GO；实际后端4K、聚合预算和支付启用仍是独立发布Gate。

## 真实Chrome行为（本地合成API，无模型/Stripe调用）
- 390×844：首页原生file input computed display=none；hero唯一初始Upload，表单无第二picker；上传区rights checkbox=0，声明原文保留，body无中文，未横溢出。
- 实际点击hero触发隐藏input click恰好一次；选择合成PNG后prepare请求数仍0；无需勾选点击继续，才发送4096/rights=true/resize=true，进入免费old_photo quote。服务端是显式标记的local fixture，不算生产API或falE2E。
- 320×740：Tools/Pricing/Examples/Guides/More全部位于16..304px内，控件高度均44px；无横溢出。
- 1440×1000价格：显著展示Face1 credit/photo、OldPhoto4credits/photo；4K超过才缩小、小图实际输入、不承诺细节真实性。Free+月订阅+一次性套餐金额/周期未改。
- 发现quote变矮后可能滚到标题以下，已修复并真实复验：quote focus=true，top169px高于header bottom153px，确认按钮bottom628px在844视口内；无checkbox。对应mobile-quote-final.png/quote-visibility.json。
- 日期格式固定en-US；用户设备的系统文件窗口语言不由网页控制，不声称改掉了操作系统语言。

## 证据清理
旧确定性image QA会在回归中改写历史hero的两个运行时间，已恢复原始provenance日期，未篡改像素或把旧素材冒充新生成。未进行Owner明确停止的付费分辨率质量比较。

## 发布前依赖
后端4K schema/consumer geometry、默认runtime两工具1/4cost映射、全局USD5/day与30total聚合守卫/旧账保留、checkout/续费风险闭环及独立复核；不得仅因前端826绿测就打开新收款。最终部署仍须同源commit/push、迁移与版本/HTTP/browser回读。
