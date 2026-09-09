# Face Photo Restorer — Project Control

> 当前更新（2026-09-09）：下文旧阶段快照已过时，不能用于阻断本轮返修。当前权威：`docs/control/owner-product-reset-2026-09-09.md` + Kanban `face-photo-restorer`。正式站 `https://restorephoto.org/` 已可访问；Owner 要求重新审视并修改 OAuth、非人脸示例及产品页面偏差，冲突的旧文案/设计冻结不再适用。
>
> R9当前核验（2026-09-09 13:46 UTC）：业务状态 `LOCAL_QA_ACCEPTED / RELEASE_QUEUED / NOT_YET_DEPLOYED`。独立R2报告`docs/qa/r9-final-independent-qa-r2.md`已由主控完整回读，原OAuth别名及Cookies两项P1本地关闭；Worker189/189、Web654/654、site53/53、真实workerd66记录、浏览器40组合均有原始证据。主控本轮亲跑alias56/56并逐一校验158文件hash未变，查看手机首页/Cookies像素。正式部署卡`t_78f40261`由suyy-front负责，当前blocked等待QA worker正式收口，未重复修改候选；将同批发布API与site并独立回读生产版本。Owner已授权本项目产品/SEO优化、正式部署、Google登录修复、项目进程级QA执行，不再等待同范围部署批准。本轮尚未部署。
>
> 独立QA `t_c852b97d` run360已完成，完整报告docs/qa/r9-final-independent-qa.md已回读：旧退出HTTP/断网/pending/重试/竞态、默认fetcher、TTL通过；46 Web套650项通过、16认证浏览器场景通过。整体NO_GO两项：OAuth alias重新进入Google、Cookies正文桌面/手机x=0。总控亲跑alias RED并看Cookies390截图确认；工作DONE不等于产品GO。
>
> 后端原卡`t_fb753e52`已恢复suyy-back，R3实现完成，报告docs/qa/r9-oauth-repair-r3.md。总控亲跑最新全Worker189/189 + SQLite三组 + build均exit0；只在内存撤销R3 safeReturnTarget块后文件hash精确匹配R2基线，证明既有checkout与其他OAuth补丁保留。当前为已复核候选，仍待合并独立ReQA/部署，不声称真人Google通过。自动分解四子卡已审计归档，未重跑R2。
>
> SEO只读`t_b17ba4bc` run361完成；完整r9-seo-release-review.md已验。SEO最小实现合同t_38d0bd20合并原前端卡t_abcb1e95并归档（run362曾被gateway启动，只读核验后因QA候选保护停止；无实现修改，非实现DONE）。前端run363已交付Cookies P1+生产/预览索引分流、canonical/永久URL收敛、404、真实示例压缩及文案资源身份修复；/proc已核验该worker继承单次HERMES_YOLO_MODE=1。QA期间未修改候选，当前QA已释放后才启动返修。
>
> Backend run364曾被gateway抢先派发无批准环境，总控回收；gateway再次启动run365仍无该环境，但已正常完成实际测试，仅可选execute_code比较受审批。没有重复要求Owner批准，主控已独立完成对应纯内存hash比较。未改全局安全或profile。
>
> 本次接棒已回读前端R2与SEO实现报告、最终test-summary及原始浏览器日志：48套654项、site-worker53项、真实workerd66记录、Chrome40组合+2任务通过；初始networkidle失败已诊断并保留全部任务/几何断言复跑，最终exit0。主控亲跑site-worker53/53、diff-check通过，158项候选manifest逐项hash一致，直接查看390px首页与Cookies截图确认边距和上传控件可读。run363因90轮预算耗尽未完成看板状态，gateway重复启动run366；主控reclaim并确认该运行停止，接收t_abcb1e95为DONE_CANDIDATE，不把自测当独立GO。
>
> 原QA卡done后官方block/unblock均拒绝重开，因此创建唯一后继独立复验卡`t_207a932d`，依赖两实现卡和原QA，输出`docs/qa/r9-final-independent-qa-r2.md`。已用批准的单进程dispatch启动，PID2665745的精确cmdline和environ确认HERMES_YOLO_MODE=1，runs/log确认真实加载QA/SEO技能及读取项目。候选冻结，不重复派活跃卡、不启动生产发布；独立通过后按已有授权立即交部署worker。未部署，不删除接棒cron。
>
> 后续自动路径：前端完成→总控验候选→原独立QA复验OAuth/Cookies及新SEO矩阵→有能力worker正式deploy（dry-run、版本ID、URL）→主控线上桌面/手机与匿名API回读→通知hunter真人Google。保护checkout/支付状态、隐私安全来源归因、验证分析标签；不额外收费/真实照片/外发。全部收口才删除指定接棒cron，其他job不动。

## 历史阶段快照（仅供追溯，不代表当前运行状态或授权）

- project_slug: `face-photo-restorer`
- source_brief: `/home/projects/face-photo-restorer/docs/control/source-implementation-brief.md`
- target_market: US / English
- product_type: AI image restoration tool
- primary_keyword: `face photo restorer`
- final_domain: `restorephoto.org` (purchased at Namecheap; DNS unchanged)
- github_target: `supoju/restorephoto` (private during incomplete production work)
- current_business_state: `PREPARE_PAID_LIVE_IMPLEMENTATION`
- current_execution_state: `RELEASE_DELTA_CONTRACT_AND_REPOSITORY_SETUP`
- authority: Hermes Kanban board `face-photo-restorer`
- active_owner_override: `/home/projects/face-photo-restorer/control/owner-decisions/owner-domain-paid-preparation-github-2026-08-23.md`

## Frozen owner decisions

- The project will be built; Research must not reopen the build/no-build decision.
- Broad brand/domain direction; narrow homepage acquisition intent.
- Homepage `/` targets `face photo restorer` in phase one.
- Core promise direction: identity-preserving restoration.
- No unsupported claims such as perfect, 100% accurate, always free, or forensic-grade recovery.

## Current authorized scope

- Owner selected `PREPARE_PAID_LIVE` on 2026-08-23.
- Final domain is `restorephoto.org`, purchased at Namecheap; DNS is not yet authorized.
- Production-path and payment implementation in non-live/test-safe form are authorized.
- GitHub push to private `supoju/restorephoto` is authorized.
- Technical SEO repairs are authorized, but search submission and public indexing are explicitly held until payment and all related release work are complete and Owner later approves them.
- fal hosted adapter development is authorized against `fal-ai/codeformer`; no self-hosting or redistribution of CodeFormer source/weights.

## Explicitly not authorized

- Namecheap DNS changes or production/public deployment.
- Public indexing, GSC/Bing/IndexNow submission, or sitemap submission.
- Live payment activation, real charges, or provider spend.
- Processing real user/family photographs.
- Analytics activation, external posting, outreach, or public launch.

## Owner pending inputs (non-blocking for current stage)

- Brand and permanent domain.
- Production activation of the selected fal hosted model/API remains subject to G3 Compliance and Release Gates.
- Retention/deletion period.
- Free preview resolution/count.
- Account requirement.
- Credits/pricing/payment provider.
- Analytics provider and production stack.

## Stage status

| Stage | Owner | Status | Gate |
|---|---|---|---|
| 01 Research evidence completion | 苏探 / `suyy-coding` | DONE_ACCEPTED (`t_69fbde7f`, Gate `t_37efd58f`) | Research Gate PASS |
| 02 SEO/SERP/IA red team | 苏引 / `suyy-arch` | DONE_ACCEPTED (`t_06a39d49` + repair chain, Gate `t_beb3e9d4`) | SEO/IA Gate PASS |
| 03 PRD + model benchmark contract | 苏策 / `suyy-pm` | DONE_ACCEPTED (`t_3b7d7c2f`; prior overbroad amendment task `t_4e7dd361` archived) | 46/46 current probes + 103/103 compatibility probes PASS; G2 remains mandatory after Stitch |
| G1 Owner PRD | hunter | DONE — corrected scope recorded 2026-08-19 | G1 originally ended at verified Stitch design; the later explicit G2 record now governs Stage 07/08 authorization. |
| 04A Pricing | 苏账 / `suyy-qa` | DONE_ACCEPTED (`t_cb08e898`; final manual Gate `t_4061784b`) | Six validators PASS; 58/58 semantic tests; narration mutation fail-closed; monthly proposal frozen for Copy input only |
| 04B Compliance | 苏盾 / `suyy-devops` | DONE_ACCEPTED (`t_cf72353f`; final manual Gate `t_f61932ac`) | Canonical PASS; 32/32 negative tests; both isolated authorization mutations fail closed; Copy/Stitch-only scope with mandatory G2 stop |
| 05 Copy Freeze | 苏笔 / `suyy-ui` | DONE_ACCEPTED (`t_13b4ba4c`; final manual Gate `t_f8aeba9b`) | Exact safe-hats and Stitch→G2 authority chain fixed; 14/14 copy scan + 8/8 project validator + mutation PASS; unlocks Stitch only |
| BA0 Private Synthetic Parameter Pilot | 苏策 / `suyy-pm` | DONE_ACCEPTED (`t_463a75d0` + provenance repair `t_30861589`; final manual Gate `t_b601b3d7`) | 6/6 fixed-seed responses matched seed 20260820; $0.0528≤$0.10; default 0.5/2/true + alternative 0.8/2/true; private/not BA1/not public-cleared |
| 06 Design Source | 苏设计 / `suyy-design` | DONE_ACCEPTED | Owner accepted the near-black Stitch direction and responsive Hero sources; frozen Copy remains content authority. |
| G2 Implementation | hunter | DONE_ACCEPTED (`t_df5a905b`) | Stage 07 authorized; local/private Stage 08 authorized only after independent Stage 07 acceptance. No release/public scope. |
| 07 API/Data Contract | 后端开发 / `suyy-back` | DONE_ACCEPTED (`t_c14b7a8b`; Gate `t_d096a634`) | Canonical validator and independent semantic probe PASS; unlocks local/private 08A/08B only. |
| 08A Frontend | 前端开发 / `suyy-front` | DONE_ACCEPTED (`t_70b95b2b`; Gate `t_3881202d`) | Babel transform root cause fixed; honest Contact TS types restored; typecheck, 81/81 tests and build PASS; claims/backtick/placeholder scans PASS; 16/16 Chrome probes and 8 key legal screenshots independently accepted. Evidence: `docs/implementation/frontend/stage-08a-r3-evidence.md`. |
| 08B Backend | 后端开发 / `suyy-back` | DONE_ACCEPTED (`t_769056ca`; Gate `t_ba73a312`) | Coordinator reran 15/15 tests, lint/build and independent negative probes. Numeric `fidelity`, product-frozen upscale 2, exact five-field allowlist and unknown-state fail-closed are accepted for local/private implementation only. |
| 09 PM/SEO/Compliance recheck | 苏策 + 苏引 + 苏盾 + 苏账 + 苏笔 + 前端开发 | DONE_ACCEPTED_PRIVATE (`t_e376b8c3` PM `PM_GO_PRIVATE`; `t_8c0018ce` Pricing `PRICING_DONE_ACCEPTED_PRIVATE`; legal authority 37/37; Copy R3 accepted; Frontend Stage 09E accepted; SEO `t_a406b846` = `SEO_GO_PRIVATE_RELEASE_PENDING_OWNER`; Compliance `t_36cc7873` = `COMPLIANCE_GO_PRIVATE_PUBLIC_RELEASE_BLOCKED`) | All private implementation Gates accepted after coordinator correction of stale cross-status wording. Public release remains fail-closed on Owner inputs, paid-live prerequisites and S-Lab/CodeFormer/fal authorization chain. |
| 10 Independent QA/Re-QA | 苏策 + 前端开发 | DONE_ACCEPTED (`t_2acbf522` = `QA_GO_PRIVATE_RELEASE_BLOCKED_OWNER`; `t_851b5df4` superseded audit; repair `t_13161650` DONE_ACCEPTED) | Final report: `docs/qa/stage-10-private-final-acceptance.md`. P0=0, private P1=0; former Pricing dead-CTA and Contact fake-success findings CLOSED at 1280×900 and 390×844. Frontend 18/18 suites, 162/162 tests; backend 15/15; live keyboard/DOM/no-overflow/no-external-request evidence accepted. |
| G3 Release | hunter | WAITING_OWNER (`t_d0acdb6a`, todo / not promoted) | Private preview needs no further decision. Any public lane requires model-license closure, grouped Owner legal/service inputs and explicit booleans. Defaults: deploy=false, dns=false, public_indexing=false, analytics=false, payment=false, real_user_data=false. |
| 11 Launch | 苏运维 / `suyy-ops` | NOT_CREATED | Launch Gate |
| G4 Public Growth | hunter | NOT_CREATED | Channel/budget allowlist |
| 12 Review | 苏复盘 / `suyy-review` | NOT_CREATED | 7/30-day review |
