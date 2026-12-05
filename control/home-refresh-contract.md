# RestorePhoto 首页与订阅改版 — 当前唯一增量合同

Owner: hunter，Telegram 当前明确指令。基线 d698d64，隔离候选 /home/projects/restorephoto-home-refresh。旧首页与 credits_20261130 公开新售合同由本合同替代；历史证据保持只读。

## 已批准产品范围
- `/` 只展示/执行 Old Photo Restoration（old_photo），不混入 face 工具。首页一个突出上传 CTA，不带 credit 字样。上传卡/结果态正常动作不计作竞争 hero CTA。
- Face Enhancer 保留独立 `/restore-blurry-face-photo/`。旧 `/restore-old-family-photos/` 保留可用入口、同一 old_photo 工具，不制造另一种模式；SEO迁移不得盲目改DNS或索引。
- 顶栏唯一产品菜单 Tools，展开至少 Face Enhancer 与 Old Photo Restoration（首页）；未来可扩展。Pricing/Guides/Examples 放 footer/适当正文，不竞争主导航。
- 每页一个修复类型，移除 free/paid 单选。客户端读取 quota 自动选用 eligible free，否则 paid；额度不足弹出可关闭付费引导并保留选图，不自动发起结账。扣费/尺寸仍在执行前明确确认，不静默消耗积分。
- Free: Google verified，每30天一个成功结果，face/old_photo 共享一份免费额度，不累积。沿用失败不扣/安全预算/并发hold/输出moderation/幂等。免费处理输入长边512，old_photo需验证padding/output geometry适配，不自动链式调用。
- 新售候选（USD）：Free $0；Monthly Family $5.99 / 120 credits；Monthly Archive $9.99 / 240 credits。月订阅每成功缴费账期发额度、账期到期、不滚存、可取消续费、已付当期可用到期。一次性 Small $2.99 /24 credits；Album $6.99 /64 credits；12日历月有效。face=1，old_photo=4。高档订阅每美元积分更多，一次性每积分比任一订阅贵。
- 不存在真实旧用户为Owner业务输入，但不删账本/安全校验、不覆盖不可变Stripe Price；新slug/newPriceEnv与offer version，旧记录保持可读，不为历史包装UI。
- 公共文案/FAQ/Terms/Refund/Privacy/llms与真实实现同步。不得声称无法保证的画质、训练排除或立即物理删除。无虚构Most Popular统计；可标推荐套餐。
- 至少3组西方人物（虚构成年人物）旧照Before，由配置的OpenAI Image生成；每个After来自对应Before的真实fal-ai/image-apps-v2/photo-restoration输出。提供来源/参数/request ID/hash；网页简短披露synthetic/not customer。不得将另生成的After当修复结果。
- 手机减少重复区块，上传靠前，320px套餐纵向，触控>=44px。

## 成本与调用边界
fal官方 llms.txt 当前报价 $0.04/image（本轮读取）；保守变量成本假设每成功whole-photo $0.05，并另列Stripe参考费率2.9%+$0.30非账户实收。实际模型账单未知。素材最多3次来源生成+3次修复，若失败/未知不自动重提；已有第1次 image_generate 已完成。不得无界grid/质量重试。只从 /root/.hermes/.env 安全加载现有 FAL_KEY，不输出/持久化凭据。

## 环境与安全边界
允许本地代码/合成素材制作/构建测试/临时noindex预览。不修改其他profile配置/定期任务，不用看板。正式发布、Stripe真实新售价格/生产registry/生产开关与用户付款分开验收，当前不擅自执行。保留来源归因与隐私安全，模糊结果不计失败并自动重发。最后须真实浏览器验证，独立合规/QA裁决前不打开生产新支付。
