# RestorePhoto 改版上线授权

Owner hunter 在本线程明确：『大内总管，可以按照这个进行修改和部署』。

解锁：按 home-refresh-contract.md 修复与部署现有 restorephoto.org，更新 restorephoto-api/site、必要D1前向迁移、新Stripe产品/Price及registry、订阅Portal配置。保留既有DNS绑定/邮件/索引边界和其他项目，不新建或更改域名，不恢复外链/其他已暂停Hermes定期任务。现有运行时保留照片清理/队列恢复的系统触发器，这不是外链任务。

支付金额币种使用原站USD；新套餐范围 Free/Family5.99月120/Archive9.99月240/Small2.99次24/Album6.99次64。Stripe创建目录不等于付款验收，不代填卡/不真实刷卡。QA/合规NO-GO时不启动生产新支付；如发布后发现高风险缺陷先关闭对应运行时开关并回读验证，不静默削减消费者承诺。

已裁决：恢复既有可审核未用一次性积分按原购买金额比例退款保护，不因更换定价删除；补明付费expected2x最长2048与保留原框；政策修订日期2026-12-05。独立验收未闭合前不得声称上线完成。
