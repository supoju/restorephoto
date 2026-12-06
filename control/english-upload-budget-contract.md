# Owner追加指令：英文单上传 / 顶部导航 / 正式预算

Authority: hunter 当前消息明确要求解释512px、说明工具积分、只留一个上传入口、保留使用权声明但取消勾选、网页不出现中文、确认运营预算、顶部显示价格和其他菜单，并执行。最新合同覆盖home-refresh-contract中顶部仅Tools和checkbox的旧要求。

## UI合同（parent负责web）
- 首页只保留hero的英文Upload an old photo入口；原生file input设hidden，不显示浏览器语言的选择文件/未选择文件。选择后有英文Change photo次要操作，未选择前不出现第二个竞争上传控件。Face/其他独立workspace自带一个英文Upload photo入口。系统文件窗口语言由用户设备决定，不改用户Chrome语言。
- 保留确切声明 I confirm I have the right to upload and process this image.，在提交前邻近动作展示为文本，取消checkbox和无谓确认门槛。用户点击继续/处理才提交同意字段，不在选图或浏览时自动上传，不弱化后端校验。保留前次防换图竞态、同步锁和quote确认/resize保护。
- 全站导航顶部显示Tools（两个工具），Pricing、Examples、Guides；About/Contact等在移动Menu渐进披露且均从顶部可达。390与320真实验收，无横溢出、44px。
- 可见文案纯英文，隐藏原生file控件杜绝本地化中文按钮。格式化日期也显式en-US；网页中文扫描只剔除script内容，不以源码汉字注释判产品有中文。
- 将Processing up to512解释为免费preview：AI处理前先按比例缩至最长边512，而非最大上传尺寸；付费最长边1024、预期2x并非画质保证。主价格区明确Paid Face Enhancer=1credit/photo；Old Photo Restoration=4credits/photo；free allowance可任一工具，不从积分扣。首页hero不放积分数字，上传/价格辅助说明可出现。

## 预算与付费合同（backend实现，parent控制生产配置）
Owner说运营预算确认，按此前默认推荐明确执行：全站每日$5、累计$30，USD，本地保守预估调用reservations，非供应商账单硬限额。历史已用保留，绝不能重置已花/未知hold。该额度包含normalization与模型调用，不得两类各给30导致名义上限翻倍。使用已有env MAX_*和policyVersion，不突破Free Worker64变量（当前63）；没有Owner升级平台授权。
- 免费和付费dispatch同受UTC每日与累计聚合上限限制，normalization也计入。reserve前原子CAS，失败/unknown不自动释放预算或重发；恢复既有request ID不二次占额。
- public catalog+新checkout在预算耗尽时fail-closed；不可继续收新订单。必要时低余额不足覆盖所购套餐的现有未履约paid credit obligation时拒绝新售，不能以一次请求尚能处理假装可以履约整包。已有Portal、webhook、退款、任务查询/下载/删除保留。
- 现有NORMALIZATION_MAX_ATTEMPTS_GLOBAL50、GENERATION_MAX_GLOBAL_SUBMITS20是早期验收硬限，按预算推导安全上限而不是无限；同个人保护保留合理受限。
- 重点核实default runtime paid policy: r12PaidBudget目前只映射cost5/10/20，但当前face1/old_photo4；新付费scheduler不得undefined reservation。测试必须走真实createCloudflareRuntime/handler→真实SQLite scheduler（合成provider）覆盖两工具，不是直注policy绕过。
- 支付目录/Portal既有真实新Price不重建、不改金额/额度。只有实现/独立复核GO与预算配置读回后才能new_checkout_paused=false。真实刷卡由Owner亲自执行，不自动扣卡。

完成：最终源码全测、浏览器纯英文单入口/声明无checkbox/顶部菜单、独立安全复核、commit+push同源部署、正式域与API/额度耗尽负例回读。不得恢复外链定期工作。
