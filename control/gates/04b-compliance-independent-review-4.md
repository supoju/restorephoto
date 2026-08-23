# 04B Compliance Final Recheck — Independent Review 4

- 对象：04B-R3 `t_ced877dd` / run 57
- 结构与新增测试：PASS
- 人工语义结论：`NEEDS_REPAIR / NO_GO`

## 已独立通过

- R3 negative harness 10/10 PASS。
- canonical validator PASS。
- 三份 CSV schema PASS；17 DF / 15 processor + 1 license-authority / 0 sample。
- OpenAI 对输入和输出图片分别审核；输出不可用 fail-closed。
- provider 不再冒充 IMPLEMENTED/VERIFIED。
- 许可内部评估增加 Owner + counsel 双闸门。
- §2258A(h)/§2258B/§13032 主段已修。

## 仍须外科式修复

1. §4.1 step 5 仍写：`S-06` blocked 时“Service must be free-of-charge only”。这仍可被读成免费公开服务可用；必须改为：所有 public free/paid/beta 均 blocked，仅 §4.5 的 Owner-named + counsel-confirmed internal evaluation 例外。
2. 风险 ledger `C-RISK-31` 仍只写 Owner 授权内部 cohort，遗漏 counsel。
3. 风险 ledger `C-RISK-32` 仍保留已废弃的“S-08 disabled 时 pixel/size sanity 可替代 output moderation”描述；必须替换为 S-07 output mandatory。
4. 风险 ledger `C-RISK-34` 仍把保全写成 §2258B、写“NCMEC by counsel only”；应为 §2258A(h) 保全，§2258B limited-liability，授权合规负责人按 counsel-advised 流程提交。
5. §7 仍写永久 deletion-request audit hash，§7/Privacy 仍写 default 30 days；必须改为 `PROPOSED_PENDING_OWNER` / `pending-OD-07`，不得擅自冻结永久或默认期限。
6. Analytics 被反复称为“only non-linkable aggregates”，但第三方可收到随机 `session_id` 并在同一 session 内关联事件。应统一为“pseudonymous session-level events；不含 account/asset/order/upload IDs”，不能称完全 non-linkable。
7. S-08 若未启用不影响主链；只有“configured/enabled 后调用失败”才 fail-closed。修正 matrix/contract歧义。
8. 更新负向测试，必须明确抓住以上旧句；重新运行全绿。

不得扩大范围、不得重写长文；只做定点替换并更新 validation 当前结论。
