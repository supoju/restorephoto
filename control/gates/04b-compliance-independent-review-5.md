# 04B Compliance Contract Gate — Final editorial check

结论：`NEEDS_EDITORIAL_FIX`。

R4 的 15 项负向测试、canonical 和 CSV 已通过。仅剩一处操作语义：

- `C-RISK-34` 仍写 `NCMEC CyberTipline submission is by counsel only`。改为：由 Owner 指定并授权的 compliance/legal-safety 负责人按照律师确认的适用性、范围和流程提交；普通 Support/工程/一线审核不得提交或访问。

同时让负向测试断言旧 `by counsel only` 句不存在，新授权语义存在；更新 validation 当前结论。不得扩写。
