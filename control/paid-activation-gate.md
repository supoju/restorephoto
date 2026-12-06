# 新付费激活门禁

**最新状态：Owner已确认运营预算，按此前默认推荐每日$5、累计$30执行。** 原“等待预算确认”事项关闭；现等待4K/聚合预算实现与独立验收，随后再开放新收款。无需再次向Owner索要同一预算授权。真实刷卡仍由Owner本人执行。当前实施合同见 `english-upload-budget-contract.md` 与 `4k-input-policy.md`。

## 以下保留首次发布时的历史记录

正式改版部署已获Owner授权。发现生产仍为早期验证预算：RESTORE_MAX_RESERVED_USD_MICROS_TOTAL=1000000，且有限的全局 normalization/generation attempts。这一总预算不足以支持常规订阅履约。

已通过本线程 clarify 请求Owner选择正式运营预算；10分钟内未收到选择，不能视为允许提高API消费。故本轮先部署已验收改版与新目录，保留既有模型消费边界，new_checkout_paused=true，不新收款。免费任务仍受既有准入与预算保护。Stripe四个新目录对象已创建并逐项GET核对，portal允许账期结束取消；它们不等于付款验收或付费已开通。

后续Owner明确预算后：校准全站累计/每日预算和有关attempt上限，不清零既有消费；核实耗尽时新结账也fail-closed；运行预算负向测试、独立复核，再设new_checkout_paused=false并部署回读。真实刷卡由Owner亲自操作。
