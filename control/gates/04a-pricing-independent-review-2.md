# 04A Pricing Recheck Gate — Independent Review 2

- 结论：`NEEDS_REPAIR / NO_GO`
- 对象：04A-R1 `t_8a3709c4` / run 50
- 结构验证：脚本均 exit 0；但语义 Gate 未通过。

## P0

1. **扣费时点仍违反 PRD。** `pricing-contract.md` §12 仍在 `generation_succeeded` 扣 paid credit，并在失败时回滚。必须改为：生成成功与 signed URL ready 都不扣；只有幂等 `downloaded/download_completed` 扣 1；失败/超时/拒绝永不扣。
2. **Pass 倒挂未修。** `$9.99/40 credits/30d` 比 `$19.99/35` Family 更便宜且额度更多，且都不是自动续费。删除 P0 Pass，或重做价格/额度/权益，不能以“短期”解释经济倒挂。
3. **benchmark 公式把 repeat 与 retry 混为一项。** 文档同时定义 `repeats=2` 和 `retry_factor=1`，但 aggregate 乘 `2×1`；若每个 intentional repeat 都允许 1 次 retry，应是 `repeats × (1+retry)`，当前 `$6.08` 少算一倍。必须分别定义 quality runs、reliability repeats、expected retry rate、hard retry cap，并给 expected/hard-cap 两套预算。
4. **完整 COGS 仍未进入基准/压力。** Queue/R2/operations 仍 UNKNOWN/0；失败重试产生模型成本却被“失败不扣费”错误视为已消化；fraud 明列但不进 margin；因此不能宣称“含失败重试/存储/滥用后仍≥75%”。OpenAI moderation 免费是当前第一方 FACT，R2 公价可作候选栈敏感性，未知项必须进入 non-zero worst-case reserve 或明确排除贡献毛利结论。
5. **fal billing axis UNKNOWN 与 entitlement 冲突。** 前文正确写 UNKNOWN，后文却冻结“1 credit=1张（按输出MP）/扣费以输出MP计”。在 BA1 账单事实前只能提出 credit per successful downloaded asset；MP 轴作为成本敏感性，不得冒充用户计费事实。

## P1

1. 设备指纹仍存在。PRD 禁止可反识别 fingerprint；改成短寿命、不可跨会话/跨站关联的 abuse token + edge IP rate-limit + Turnstile，且定义 TTL/rotation，不能只写“不进 Analytics”。
2. 免费额度在 `preview_started` 即消耗，与“失败不计额度”矛盾；成功免费额度只能在 `generation_succeeded` 记，安全尝试限流另计。
3. §10 虽标 CROSS_INPUT，仍写死 7天/30天/按比例退款、不复用支付方式等；全部改成明确提案表，不得进入 FAQ/用户文案。
4. “实测成本上限”仍存在，但没有真实调用或账单；改为“公开价敏感性上界/尚未实测”。
5. Pass 仍售卖 Balanced/P1 强度档，benchmark 前不允许。
6. `single $7.99` 行仍将整包价格当单张敏感性，删除以免误导。
7. 验证报告漏掉独立审计补充项，却自称全 P0/P1 closed；validation 必须如实披露第二次 NO_GO。

## Recheck

- 重新跑现有脚本之外，新增扣费状态机断言、Pass anti-inversion、repeat/retry dimensional check、COGS completeness 和禁止 fingerprint mutation。
- 所有套餐只保持 `PROPOSAL_PENDING_OWNER`；不得自行解锁下游。
