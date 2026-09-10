# R11 定向商业审查：研究可验收，候选未可售，当前数字页面可继续精简

任务 t_2712391c；按主控最新 R11 评论执行，不重开 R10 已关闭反例。工具时间见 `r11-commercial-evidence/verification.json`（2026-09-10 UTC）。本报告是产品合规/商业风险审查，不是律师法律意见。

## 1. 裁决与范围

- `RESEARCH_REVIEW_PASS`：接受 $4.99/20 Standard 及整体 20/75/40/90 梯度为唯一有条件研究候选。独立 Decimal 算术复算通过，不等于假设已证实。
- `COMPLIANCE_NO_GO_R11_COMMERCIAL_ACTIVATION`：新数字上线、新销售/推理恢复目前 NO-GO。真实美元计费轴和上限、按档真实预处理、新旧权益兼容与 Owner 正常70%/压力50%门槛均未关闭。保持 checkout/provider 双保护；本卡没有改动开关。
- `CURRENT_NUMBER_COPY_LOCAL_GO_WITH_TARGETED_EDITS`：当前 $4.99/$14.99/$7.99/$14.99，15/75/60/250 credits，对应3/15/12/50张的本地紧凑页面改版继续。§5仅有几处短语/共享规则修订，不要求恢复冗长旧freeze，不阻塞布局工作；不据此授权部署。
- 接受 R2 `local_GO`：原P0-A/B/C与P1-D已在冻结候选关闭。本轮62文件对该R2 manifest逐hash一致；248/248、10/10是既有独立ReQA结果，**本卡没有重跑完整Worker或旧7+4反例**。local_GO不等于生产迁移或商业可售。
- 不改变身份支线已授权的独立QA/发布范围。没有新建/拆分/派发任务，没有提交git、部署、生产D1、真实照片、付款、付费模型、外发或Secret读取。

关键输入：`docs/control/r10-owner-product-followup.md`、`docs/control/r11-pricing-hero-owner-brief.md`、`docs/pricing/r11-competitive-pricing.md`及模型/JSON/公开证据、`docs/qa/r10-ledger-independent-reqa-r2.md`、`docs/copy/r11-pricing-compact-copy.md`、当前源码。R10旧报告原样保留。

## 2. 独立实证：事实、计算和未知分开

### 2.1 真正执行了什么

`python3 docs/qa/r11-commercial-evidence/verify.py` exit0：

- 未导入上游模型，以独立 Decimal 实现复算300行（敏感性、整体梯度、当前最大输入暴露），检查费用各分项、付费/免费attempt成本、K、总成本、贡献、单位价、完整边际上限、provider MP上限、免费分摊上限；容差小于1e-9。
- 篡改 total_cost、margin、paid_cost_per_success 三个负例分别被拒。不是只检查JSON中PASS字段。
- 15份公开HTTP原始快照hash和11份价格研究源码快照hash通过，11份当前源码无变化。
- 另核对R2冻结62文件，当前全部一致，见 `r2-current-check.json`。只继承该版本既有本地测试裁决，未冒充Cloudflare D1测试。
- 所有研究输入与本轮源码hash留在verification.json；无模型/支付调用。

重放只写本新证据目录，不执行上游会覆盖pricing证据的main函数。复算证明算术与显式参数一致，**不是独立证明参数真实**。source hash证明留存完整性，不等于竞品付款、效果或供应商账单。

### 2.2 梯度复算（全部用尽SD，新规范假设）

| 新版本研究候选 | USD/SD | 正常贡献率 | 压力贡献率 | 滥用/低转化贡献率 |
|---|---:|---:|---:|---:|
| $4.99一次性 / 20，grant100 | 0.249500 | 76.13% | 51.16% | -19.08% |
| $14.99一次性 / 75，grant375 | 0.199867 | 80.63% | 58.10% | 20.55% |
| $7.99月付 / 40，grant200 | 0.199750 | 77.16% | 52.29% | -1.04% |
| $14.99月付 / 90，grant450 | 0.166556 | 78.11% | 52.66% | 11.70% |

每成功SD仍扣5，不改全局扣费来放大旧余额，不将照片数与credits叠加。月付需含Billing额外0.7%；月付照片数是每付费周期，不保证每30天。Starter与Family单张差异极小，不能宣称巨大订阅折扣。

小包20张正常/压力贡献USD为3.798792/2.552905；正常/压力完整边际成本约0.018222/0.047345每成功，维持70%/50%上限约0.033512/0.050240。压力provider工作包络7MP，允许约7.459563MP/attempt；这是其余假设固定后的预算反解，非fal承诺的硬上限。30张压力41.67%，50张正常65.17%，不满足所提双门槛。20仅是指定离散候选中通过者的最大值，并非全市场最优张数。

### 2.3 不得混同的证据

1. 当前源码 `stripe-client.js:7–12` 四价/grants是可查事实；公开价格快照是当时访客所见，并非已完成checkout。未来改价必须原子同步后端、页面、法律页和购买版本。
2. fal公开元数据 `$0.0021/megapixel` 是公开价，`minimumUnits=null`不是零起收。输入/输出/双轴、十进制MP分母、取整、2x、多脸、收费失败/附加费上限仍待endpoint专属确认。
3. 输入1024²/输出2048²、免费512²/输出1024²均是待实现规格。`consumer.js:70–96`仍签原图送provider；`ledger.js:54–70`仅像素准入和次数预算，不resize、不证明美元封顶；adapter强制2x且result仅抽URL/seed。
4. 模型7MP是分别上取整输入与输出的敏感性包络，不是已确认双收或所有收费数学上界。K、免费5/10/50、退款/争议、运营/infra和固定分摊都是假设，不能称实际毛利、净利润、已经亏损或永不亏损。税额若内含、手续费按税后金额收取或实际商户不同，需重算。
5. 竞品只接受带日期主卡观察。restorephot.io失败与近名restorephotos.io身份待确认分列；不重复取旧搜索摘要价，不推“最便宜/更好效果”。上游15份快照已核hash，本卡未重新checkout或声称重新实测竞争站产品。

## 3. 新数值商业Gate：精确最小合同

P0在此表示“阻止新套餐/推理放行”，不是宣称旧账本未修。

| 优先级 / 缺口 | 最小可执行关闭合同 | 验证与决策边界 |
|---|---|---|
| P0 成本无已证上限 | 取得CodeFormer该endpoint费率/计费轴/MP分母/取整/起收、多脸2x、失败计费与每请求最高收费的版本化确认；重算四档及免费成本 | 优先供应商书面/公开专属文档。仅记录脱敏费率和实验编号，不读客户账单；7MP超出不自动放行 |
| P0 真实规格未实现 | 新版本真实解码、EXIF方向校正后按长边及面积约束resize；fal收到的是该变换产物，不是原图URL；明确输入/输出尺寸和格式，预处理成本入账 | 合成横/竖/超大/坏图/压缩炸弹/动画/多脸样本、请求拦截验证；未通过禁止submit。推理后丢弃过大输出不能挽回已付费用，需事前供应商上限 |
| P0 新旧权益混用 | 最小不可变购买版本记录：catalog/terms/spec/allowance/debit policy；映射旧Price/旧订阅到旧规则，新购买到新规则 | 可用一份版本映射/快照，不要求新建通用catalog平台。同用户混合旧新lot、到期跨界、续订重放、部分退款/unknown和恢复分别回归 |
| P1 Owner经营策略未批准（放行必需） | 明确批准或拒绝正常70%/压力50%，并记录实际商户国家、支付费率、税内外加、Billing/Tax/Radar与未建模成本 | 这不是法定利润阈值；Owner可决策经营风险，但不能把未知账单或无实现规格决策为已验证。默认保留现有数字/双保护，不自动改推10张 |
| P1 质量与历史补救 | 明确新规格视觉基线、既购输入/输出承诺矩阵；保护期间续费、到期、unknown、未归属风险事件有人工对账与补救方案 | 不要求客户照片；先授权/公版样本和脱敏购买条款。既购亏损reserve另计，不能由新包账面毛利隐含覆盖 |
| P1 供应商留存/公开URL | 依§4披露并核对该endpoint适用的CDN生命周期、ACL、payload/日志留存和删除能力 | 不把本站R2私有与24h等同全链路私有和24h删除；这项在恢复上传/推理前完成，不挡当前数字本地布局 |
| 既有受控发布Gate | 生产迁移/备份/前向恢复、真实D1语义与对账按已在进行的主控流程验收，双保护不自行解除 | 不另起十三阶段、不复制原反例任务、不以当前报告替代release authorization |

### 历史权益的不可缩水验收

- 当前源码及SQL未找到 `catalog_version/spec_version/purchase_terms_version`；这不是旧R2安全回归，是新增规格需要的版本兼容能力仍无本轮证据。
- 新grant不能原地重写旧Price含义、旧余额、原到期或已购尺寸；旧订阅下一期也不能仅因amount一样就无通知换规格。旧purchase的原始条款、金额和退款分母必须可回放。
- 同时持有新旧lot时，不允许先按新小图输出再扣旧大图权益；需先明确服务规格和消费来源，不能“混合余额”掩盖实际降级。若旧权益不能履约，保持有记录的保护、由Owner提供履约/延期/自愿补偿或退款方案，不能无限维护无期限保留用户资金。
- 暂停新checkout不终止已有自动续费；确认取消不删除当前已付周期。单独保留已有结果下载、支持、取消与合规退款通路，不把全局支付禁用当唯一保护手段。
- R2已修准入、分源、过期、退款一致性继续沿用；新规格实现后只跑受影响回归，不要求再证明旧漏洞存在。

## 4. 数据流与供应商留存定向核对

实际源码路径：上传→私有Cloudflare输入→OpenAI输入安全检查→短期原图签名给fal→fal生成URL→本站下载并做OpenAI输出检查→私有R2结果→受控用户下载。额度/风险/unknown保留记录与照片生命周期不同。涉及第三方和脸部影像，不是只有本站存储。

- 本站 `retention.js:1,17–33` 为upload起24小时清理策略，失败会重试；consumer输入签名TTL900秒（:88）只控制取图入口，不会撤销已被fal取走的副本。R2清理没有调用fal删除或设置其ACL/生命周期。
- 上游已冻结并经本轮hash验证的官方FAQ `r11-competitive-pricing-fal-faq.txt:131–144` 明确：生成文件默认至少7天、默认持URL即可公开访问；提供生命周期header和ACL控制的说明。当前adapter `fal-codeformer.js:77–97`只设置认证/JSON header，没有生命周期/ACL配置证据。不能由“拷贝至私有R2”推定fal原输出变私有。
- 当前legal freeze Privacy §§3/6已披露OpenAI/fal、第三方处理、不能保证所有供应商排除训练、provider留存不由本站清理覆盖。这是正确边界，但未具体提示fal默认公开URL和至少7天；建议恢复上传前用一条明确文字补足并核对实际账户/endpoint策略。
- 建议最短披露（默认行为未被有效覆盖时）：“Photos are processed by third-party providers. Provider copies may remain after our storage cleanup; fal-generated files are available for at least seven days by default and accessible to anyone with their provider URL. See Privacy for details.” 不应在每张价格卡重复；放在上传处理提示/Privacy的相应段落。若实施并验证不同策略，必须按真实配置改写，不能先宣称24h全链路删除。
- 无需购买模型即可先核对请求header、官方endpoint文档/供应商确认、日志和URL不进入analytics、私有输出fetch的鉴权兼容。需要精确生命周期或ACL行为测试时仅在独立获批合成样本环境验证，不能读生产客户图。
- 本轮在线补查留存详情，两个猜测/链接路径404；FAQ提供的Data Retention导航实际指向fal Agent retention（聊天产品），不能将其“永远保存/不训练聊天”移植为CodeFormer API合同。fal.ai官方FAQ抽取只返回折叠标题，故保留已冻结完整FAQ为事实证据；未虚构已核验API专属详情。失败路径与排除理由见 `source-notes.json`。

禁止表达：100% private、everything deleted in 24 hours、training-free、guaranteed identity preservation、永久下载、365天存图、无水印/HD/确定2048输出（实现前）、无限、最受欢迎、行业最便宜、自动退款即到账。供应商未知不意味着可用免责一句替代必要的数据处理安排。

## 5. 简短公开文案审查：可继续实现，局部必须纠正

`docs/copy/r11-pricing-compact-copy.md`结构、四档当前数值、一次/月付分组、支持CTA、续费/不结转和共享规则方向可接受；不批准把新20张放到现有卡。当前 `pricing-copy.ts` 为R10文本，本轮只审新copy合同，没有生成/验证浏览器布局，不宣称360/390/1366截图通过。

最小修改清单（交主控验收后由既有职责落实，本卡不改其文件）：

1. **P1 free短点:78丢失confirmed。** “Failed, timed-out, or safety-rejected results do not use the preview.” 改为 “Confirmed failures or safety rejections do not use your preview.” 共享规则/FAQ补：“A connection timeout does not confirm failure. Wait for confirmation before starting again.” consumer:112–117区分provider确证timeout与本地等待超时unknown；不得鼓励免费重复投。
2. **P1 历史购买保护仅在内部§7，公开新卡/FAQ遗漏。** 在共享规则增加一行：“Existing purchases keep their applicable terms and statutory rights.” pack政策可继续简短365天；不须每卡恢复历史长段落。退款FAQ保留适用/比例规则链接，不宣称一律不退。
3. **P1 当前维护需明确，不能只说“不确认可用”。** 对已验证双保护状态使用短句：“New purchases and restorations are temporarily paused. Contact support about your existing plan.” 服务状态未知时才用原unverified措辞。QA以真实guard响应而非文案/URL推定；保留联系CTA，不出现Buy/Restore now暗示可用。
4. **P1 暂停不等于停止续费。** 订阅FAQ附：“Pausing new purchases does not stop existing renewals.” 与现有confirmed cancellation语义一致。不能把维护造成的当前权益不可履约以“不结转”一句掩盖，补救交Owner。
5. **P2 credits次级。** 本地UI按Owner要求把credits换算移次级/展开，照片数主显示；每卡只保留价格、张数、3–4短点、关键有效期/自动续费/不结转与真实CTA。首屏不堆成本/免责声明。到期与续费不应只藏法律页。
6. **个人对比边界。** 新短卡没有Compare result承诺，保留。研究§7“查看前后对比”仅作为待验转化设想；在真实成功分支未验证本人原图/结果对比前，不由静态demo/组件定义推导可用。可写“Review your saved result alongside the original.” 不把R10旧问题当新实现已失败。
7. 存储共享规则可以仅写temporary+链接Privacy，但保留upload起计和不保证完成后完整24h的FAQ说明；“same available result again”正确，不许承诺不限期重新下载。退款请求与回执分开，短copy现有表述正确。

本地布局无需等待USD证据或门槛批准。上面短句纳入同批实现及单一FAQ/schema来源核对即可，不要求无限重写或恢复旧长文。生产或恢复销售仍按本报告独立Gate裁决。

## 6. 无付费补证优先；真正需预算的最小项

零付费可完成：
1. Owner/财务提供脱敏商户费率和税口径；供应商提供CodeFormer计费轴/上限、数据生命周期/ACL的准确合同。只要费率/政策，不要API key或客户账单。
2. 既有开发范围内实现本地合成图片解码/resize与版本路由，拦截请求验证供应商收到的变换图/参数；新旧购买fixture回归。测试不访问远端模型。
3. 用真实字段重新运行本报告计算，检查四梯度、免费预算、成本负向变化；不足则报告差额，不静默放松门槛。
4. Owner确认旧权益矩阵和维护补救，再按既有生产准备流程收口；短copy当前数字页面继续独立验收。

真正可能需要Owner预算：模型质量盲看与真实实验计费核对。沿上游建议“最多16次，总计≤$1”仅作为待批提案：必须先有每请求≤$0.04的可信上限，16次provider总计≤$0.64，余量覆盖其余消耗；无单次上限不得宣称16次保证$1。仅合成/授权/公版样本、非生产、固定2x；4尺寸点+8损伤/多脸样本+最多4次必要确证对照，原大图基线若需新增调用须在16内重新分配。unknown不重投、不主动制造违法内容/422、不操作Stripe。记录匿名实验编号、尺寸、参数、单位数、实际金额与状态，不输出私有链接。样本通过只支持计费与画质，不证明长期转化/退款/利润。

预算管控：先证明每attempt成本上限，再换算次数预算；免费获客与已购履约资金分开，unknown与并发预留不能重复释放。零付费订单时free/order无定义，应有绝对预算，不扩大免费流量后再期待转化补亏。本卡不授权实验、提高额度或解除双保护。

## 7. 验收自检与交接

通过：R11最新合同完整读取；R2 local_GO与旧P0分账；300行独立算术及三负例；15公开快照/11源码/62R2 hash；当前数字与新梯度区分；历史权益、供应商留存、简短copy与预算逐项给出最小关闭合同。

未通过/未测：USD实账、endpoint上限与数据配置、新resize视觉质量/版本迁移、生产D1/销售/模型、当前新页面浏览器布局。它们没有被成本脚本PASS替代。

交付：本报告和 `docs/qa/r11-commercial-evidence/{verify.py,verification.json,run.txt,r2-current-check.json,source-notes.json}`。只新增R11审查材料，保留R10全部旧证据；待主控review-required验收。建议默认接受研究及当前数字本地精简，保持双保护；主控决定经营门槛/历史补救/是否申请有界实验，不派新下游。

[BLOCKED]
