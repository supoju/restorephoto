# 新付费激活门禁

**最新授权：4K生产部署后，Owner在本线程明确表示“可以上线部署，收款也可以开启”。** 按此授权开放新收款，不再等待同一上线/预算确认。维持已批准每日$5、累计$30的本地估算运营预算、原积分及套餐/续费语义；不清零历史占额，不代Owner真实刷卡。最终几何已有50项focused验证；独立预算复核此前被停止，不能宣称独立通过或真实付款验收。当前实现与发布证据见 `english-upload-budget-contract.md`、`4k-input-policy.md` 和 `docs/release/english-4k/`。月度续费不由本地模型预算自动停止；这是保留的运营边界，不以本次开关变更掩盖。

## 以下保留首次发布时的历史记录

正式改版部署已获Owner授权。发现生产仍为早期验证预算：RESTORE_MAX_RESERVED_USD_MICROS_TOTAL=1000000，且有限的全局 normalization/generation attempts。这一总预算不足以支持常规订阅履约。

已通过本线程 clarify 请求Owner选择正式运营预算；10分钟内未收到选择，不能视为允许提高API消费。故本轮先部署已验收改版与新目录，保留既有模型消费边界，new_checkout_paused=true，不新收款。免费任务仍受既有准入与预算保护。Stripe四个新目录对象已创建并逐项GET核对，portal允许账期结束取消；它们不等于付款验收或付费已开通。

后续Owner明确预算后：校准全站累计/每日预算和有关attempt上限，不清零既有消费；核实耗尽时新结账也fail-closed；运行预算负向测试、独立复核，再设new_checkout_paused=false并部署回读。真实刷卡由Owner亲自操作。
