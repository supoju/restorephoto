# 11B 释出前 Owner 最小决策卡

> 文件性质:本卡只收集 11B 释出前真正未决的事实项和法律/产品决策项,**不**给 Owner 拼一个不存在的运营主体、司法辖区、邮箱后缀、provider 区域或税务依据。
> 同步范围:`docs/compliance/legal/*.md` + `docs/compliance/compliance-contract.md` 草稿中的 `{...}` 占位符、`PROPOSED_PENDING_OWNER` 标记、`pending-OD-XX` 待决项。
> 写入边界:本文件**不**重写法律页正文,**不**替换域,**不**调用 provider,**不**改 SEO/封存状态;只列待确认事实 + 苏盾的非法律产品策略建议。
> 重要提醒:本卡**不是**律师意见。任何具体数字、辖区、provider 设置、年龄段、责任上限都需要 Owner 回填真实事实,**并且**律师 / provider 各自独立确认;苏盾不会替 Owner 推断这些。

## 1. 已锁定、不再重问的事实(避免重复打扰 Owner)

下列字段已经在其它 Gate / 文件里被锁定,本卡**不**再要求 Owner 重答:

- 最终域名 `restorephoto.org`、`{Brand}` 替换品牌名 — 11A GitHub 基线 / `control/owner-decisions/owner-domain-paid-preparation-github-2026-08-23.md`。
- `fal.ai` 商业使用 + hosted-API 集成路径(`S-06 = HOSTED_API_COMMERCIAL_USABLE`、`owner_override_not_licensed=true` 保留)— §3.1 / §4.5 + `docs/compliance/fal-codeformer-commercial-use-verification.md` 2026-08-23 复核。
- 11B SEO 索引封存(`public_indexing = false`、GSC / Bing / IndexNow 不投递、机器文件保持 200)— §8.1 已落地。
- Stripe Test Mode(`paymentEnabled = false`、live Stripe API key 未激活、BA1 真实计费标定未做)— §3 / §8.1 / 价格 Gate 中固化。
- 第四方处理器矩阵 (`docs/compliance/third-party-service-matrix.csv`) — 03B 终稿,字段稳定。
- 数据流清单 (`docs/compliance/data-flow-inventory.csv`) — 03B 终稿,字段稳定。
- `legal-sample-manifest.csv` 表头 + 0 行结构 — 04B 校验固化为 PASS。
- `compliance-validation.md` 18 P0 / 16 P1 / 5 P2 = 39 风险总数 + 17 DF + 15 处理器 — 已被 R3 校验固化。

## 2. Owner 必须回填的 **事实** (Owner-input-only)

下面每一项都是 **事实**,**不是** 法律建议。Owner 需要把真实存在的实体、注册号、签约主体、书面许可写进来;**没有事实就不要假装有事实**。任何 `{...}` 留空都会在律师签字 / BA1 / Owner dated signoff 之前被冻结。

| # | 字段 | Owner 必须提供 | 苏盾能填的最小事实(若有) | 法律 / provider 独立核验 |
|---|---|---|---|---|
| 2.1 | 运营主体的法定身份 | 运营主体的法定全称(英文 + 当地语言)、注册地、注册号、营业地、联系邮箱后缀 | **无** — 苏盾不知道**真实存在**的实体;Cayman / 英格兰与威尔士 / Singapore 都是苏盾**没有**的法律建议,本卡不预先填任何一个 | 需要律师确认主体在该辖区实际成立 / 实际营业 / 实际可被送达 |
| 2.2 | 适用法 / 争议解决法院 | 适用法、管辖法院、消费者强制性条款处理方式 | **无** — 苏盾不预设法系;GDPR / COPPA / CCPA / PIPL 等**不能**被简化成"13 岁等同于 GDPR / COPPA",每个辖区有自己的儿童数据规则和年龄门槛 | 需要律师**逐辖区**核对:未成年人数据、显式同意机制、可移植性、删除权时限 |
| 2.3 | 邮箱后缀的事实状态 | 哪些 `@restorephoto.org` 邮箱实际接 MX / 反向解析 / 已知会到真人 | **不预设** — 苏盾的占位是 `support@restorephoto.org` / `privacy@...` / `legal@...` / `billing@...`,它们在 DNS / 邮箱路由 / 入站 smoke **全部** 跑通之前**不**是可用邮箱 | 需要 provider / IT 真实跑通 + 律师确认入站 / 出站记录保留期 |
| 2.4 | DPA / 数据驻留的真实签约状态 | Cloudflare / OpenAI / fal.ai 各自**是否**签了 DPA、签的是哪一版、是否覆盖 EEA / UK / CH / 加州 | **不**写"标准 ToS 已经覆盖了"。苏盾不知道 Owner 的实际签约;**英国 ICO / 欧盟 DPA** 通常**要求**书面 DPA,**美国**的私部门大多**不**要求,这需要 Owner 查自己辖区法规并**记录**实际签约情况 | 需要律师核对每一个目标辖区的 DPA / SCC 要求,**和** provider 自己确认签名状态 |
| 2.5 | analytics provider 的真实选型 + 配置 | Plausible / Umami / Cloudflare Web Analytics / GA4 等的**真实**账号、真实 domain、真实 region、Cookie 策略、训练用 opt-out 是否已关 | **不**预填。Cloudflare Web Analytics **是否**"self-hostable"在 2026-08-18 时点**不是**已被苏盾独立验证的事实;苏盾**不**替 Owner 决定这一点。GA4 / Plausible / Umami 都**可能**适合,需要 Owner 按目标和辖区单独选 | 需要律师核对每个目标辖区(CN / US-CA / EU / UK / CH 等)的同意 / Cookie 要求 |
| 2.6 | 存储 / 区域设置的真实状态 | Cloudflare R2 / D1 / Queues 实际桶 region、实际是否启用 EU jurisdiction 开关、实际是否已绑定账号 | **不**预填"打开 R2 EU jurisdiction 就好了"。苏盾**不**替 Owner 配置 Cloudflare 区域;实际区域选择需要 Owner 决定后**做出来**,而不是写到纸面上 | 需要 provider 文档 + 律师 / DPO 联合核对 |
| 2.7 | retention / 财务保留窗口的真实依据 | 上传 / 生成结果 / 审核 verdict / 审计 / 账户 / 支付 / 分析事件 / 删除请求 body / 删除请求不可逆 hash 各自的最短 / 最长 / 默认窗口,**并且**每条窗口对应的**法律 / 税务 / provider 文档**依据 | **不**预填具体的"X 天"。每条 `pending-OD-06` / `pending-OD-07` 在没有 statute / 合同 / provider 文档引用之前**不**能变成数字。`§2258A(h)` 是 **§4.6 US apparent-CSAM** 分支的**特定**保留依据,**不**是普通 moderation verdict 保留的默认法 | 需要律师对每条数据类别提供 statute / 合规引用,苏账对支付 / 财务保留提供辖区税法引用 |
| 2.8 | 退款 / 申诉窗口的真实依据 | 退款申请窗口、申诉窗口、最终争议路径 | **不**预填"14d / 30d"。不同辖区 / 支付方式 / 商品形态的退款窗口**不是**统一数字,需要 Owner 提供实际业务规则 + 律师 / 支付 provider 核对 | 需要律师 + 苏账 + Stripe 真实配置 / 实际业务规则三向核对 |
| 2.9 | 法律生效日期 | 每个法律页 footer 的 `YYYY-MM-DD`(UTC) | **不**预填。文件落库日期 + 7 天缓冲是**一种**工作流选项,但具体日期必须 Owner 拍 | 需要律师签字邮件时间作为 `FACT` 来源 |
| 2.10 | 责任上限 / 不可排除法定义务 | 每用户 / 每事件 / 聚合上限金额、间接损失排除范围、不可排除法定义务清单 | **不**预填"过去 12 个月支付总额 = 0 元 = 全部免费档位"。零上限是**一种**商业策略,不是**法律**事实;具体数字需要 Owner 拍 + 律师在适用法下逐项核对 | 需要律师按适用法对每条强制义务 / 排除条款签字 |

## 3. 苏盾的非法律 **产品策略** 推荐(可改,不是建议的"事实")

下面这些是 **产品策略** 维度,**不是** 法律意见;它们的目的**只是**给 Owner 一个简单的默认起点。**每一个都可以被覆盖**,覆盖时不需要律师。

- **运营主体的可选起点**:Owner 在 §2.1 选定**实际存在**的主体;苏盾**不**预先替 Owner 选 Cayman / 英格兰与威尔士 / Singapore。
- **最低年龄的运营简化默认**:苏盾建议发布期最小年龄按 **18+** 设置,以减少未成年人图像处理 / 监护人同意 / §4.6 分支触发等运营复杂度。这**只是**产品策略,**不是**法律意见;不同辖区(美国 / 欧盟 / 英国 / 中国大陆 / 韩国)对儿童数据有不同的年龄门槛和处理要求,最终数字必须由 Owner + 律师在每个目标辖区单独核对。
- **第 2.7 / §2.8 retention / 退款窗口的常见公开参考值**(仅参考):24h 失败上传 / 24h 成功生成结果 / 90d §4.6 审核 / 180d 审计 / 30d 删除请求 grace / 7y 支付(美国 IRS 等辖区税法引用) / 14d 退款申请 / 30d 申诉。这些值**没有**被任何 statute / provider 文档 / 律师签字确认为适用于本服务;Owner 选中后必须补 §2.7 / §2.8 的法律依据。
- **DPA / 区域 / analytics 的常见起点**(仅参考):每个目标辖区先**单独**核对强制要求 → 再决定是否签 DPA → 再决定是否启用 region 切换 → 再决定 analytics provider 与同意流。**不能**用"标准 ToS 已经覆盖"作为完成态,需要把签约状态 / 区域 / analytics 真实配置写到对应证据文件。
- **`§2258A(h)` 90 天**:**只**适用于 §4.6 US apparent-CSAM 分支,**不**能当成普通 moderation verdict 保留窗口的默认法。

## 4. 苏盾的最小答复顺序

1. 先回 §2.1(主体 / 适用法 / 法院),定法律页署名落款 + `terms` §12 / `privacy` §11。
2. 再回 §2.4(DPA / 区域 / analytics 真实签约状态),定 `privacy` §11 + cookie + §3 矩阵。
3. 再回 §2.7(retention 依据),定 `privacy` §6 / `terms` §6 / `compliance-contract.md` §6 / §4.6。
4. 再回 §2.8(退款 / 申诉窗口),定 `/refund`。
5. 再回 §2.10(责任上限 / 不可排除义务),定 `terms` §12 / §13 / §14。
6. 再回 §2.3(邮箱后缀事实状态),定 `contact` 页 + 路由 smoke 测试。
7. 再回 §2.5(analytics provider),定 cookie + `privacy` §11.4。
8. 再回 §2.6(存储 / 区域真实状态),定 §11 / 部署 region。
9. 最后回 §2.9(法律生效日期),定每个法律页 footer。

每项答复以 `<KEY> = <VALUE>` 一行一条的形式给出,避免在聊天里写自然语言说明;任何推荐默认值一旦 Owner 不同意,直接覆盖推荐默认值。**没有事实就不要回填占位符** — 把 `pending-OD-XX` / `UNKNOWN_PENDING_OWNER` 留空比替 Owner 推断一个错误的数字更安全。

## 5. 不可越界事项(再确认)

- 不需要 Owner 提供:最终域名、提供商选型、定价金额、Stripe Test Mode 状态、SEO 封存状态、`fal.ai` 商业使用判定 — 这些已锁定。
- 不允许 Owner 越权替换的:§3.1 / §4.5 CodeFormer 硬禁止条款、`owner_override_not_licensed=true` 标记、§4.6 apparent-CSAM 流程、§4.7 Owner 内部 override 边界、§8.1 SEO 封存、§4.4 失败闭合、S-08 不影响主链。
- 苏盾**不会**为了"催进度"而把任何 `PROPOSED_PENDING_OWNER` 或 `pending-OD-XX` 升级为 `FACT`,也**不会**替 Owner 选实际不存在的主体、辖区、provider 设置或税务依据。
- 苏盾**不会**把任何"苏盾推荐默认值"标成"律师确认"或"provider 确认";这些标签**只能**在 Owner 提供真实书面证据后由 Owner / 律师 / provider 自己添加。