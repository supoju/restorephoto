# 总控发布验收 — RestorePhoto 首页/订阅改版

## 验收范围
- Owner已授权修改与正式部署；本次新收款保持暂停，预算/真人付款另验。不是“真实支付已通过”。
- 前端全量822/822，90 suites，零失败/skip；最后功能改动后完成typecheck/build/prerender。
- 后端终态invoice竞态真实RED复现后加事务内fence，新增2项回归；最终全量441/441与3组Python SQLite probes通过。API lint/build/dry-run通过。
- site Worker 53/53、lint及生产dry-run通过。
- 法律Python4/4通过；保留原未用一次性积分按原购买金额比例退款审查。付费2048/原画幅披露、修订日期及真实生成pin一致。
- 前后端独立报告均GO；P1红例保留，非以关闭checkout替代修复。backend source d1.js e1d00d1897cb138f150932cdcdb1df327c9ebacc9a3cadfd066cb62e81a858eb，frontend UploadTool 15909dd640ba989bdebaaeacc7796b10fcfc5d1abcbdf6139c40306766caf2c2。

## 真实浏览器与素材
- 手机390首页一个突出上传入口、无hero积分、只有old_photo；Tools两种独立工具，选择文件控件约605px、无横溢出，原生文件按钮降为次级色。
- 桌面1440价格页Free+Family+Archive第一组；Small+Album第二组，金额/周期正确。
- 320px套餐单列，5个套餐动作高度均48px。后续微调小屏说明宽度，避免窄列文本。
- 本地合成接口实际走通免费old_photo与余额face的准备→确认→结果展示；不是生产模型/付款E2E。匿名引导与额度不足弹窗保留所选文件，无自动checkout。
- 320px真实Chrome弹窗Tab六次均留在弹窗，Escape关闭，所选文件保留。键盘测试JSON及像素截图在browser/。
- 三组GPT Image2合成Before +对应真实fal After已人工看contact sheet；原PNG hash/requestID/publicWebP由真实性回归核验。首批错模型输出排除，保留纠正审计。
- 历史hero derivative时间恢复原值，测试重复写入的运行时间不冒充新素材生成日期；像素资源未更换。

## 生产准备
- 四个新Stripe Product/Price已创建并对精确目标GET验证；目录详情/registry INSERT-only SQL已保存。
- 原Portal已GET核实active/livemode/cancel_at_period_end；未创建用户Portal会话或付款。
- 生产旧配置/版本及D1最小计数基线留存。现存jobs4/quotes4/registry12；私有SQL备份不进Git，文件权限600。
- DNS/邮箱/索引绑定不变，外链及其他Hermes定时任务不恢复。生产运行时既有队列恢复/删除cleanup触发器保留。

## 发布后的必验
当前文档是发布前验收。必须记录同一Git源码commit、API/site version100%读回、前向迁移及FK/行数、四registry与Stripe/env一致、live publiccatalog checkout=false、正式域首页/工具/套餐/素材/404与浏览器交互。未完成这些不能宣称部署成功。
