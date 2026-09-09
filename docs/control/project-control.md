# Face Photo Restorer — Project Control

## 当前权威快照：R9 已正式部署并验收（2026-09-09 14:07 UTC）

- 业务状态：`LIVE_INCREMENT_ACCEPTED / HUMAN_GOOGLE_PENDING`。本轮自动实现、独立QA、生产发布及匿名验收完成；不等于真人Google、真实照片修复或付款成功已被验证。
- 最高授权：`docs/control/owner-product-reset-2026-09-09.md` 顶部；Kanban `face-photo-restorer` 为运行事实源。下方历史freeze/禁止部署/等待许可均不适用于本轮已批准范围，不复活旧十三阶段。
- 线上：https://restorephoto.org/ ，价格页：https://restorephoto.org/pricing/ 。
- 发布源码：`7fcbee9f5d139522201edabdf99bfafc21c8d193`，main，仓库supoju/restorephoto；主控独立git ls-remote、origin与本地HEAD同SHA。后续控制/验收文档提交不是新业务版本。
- 生产API：`restorephoto-api` / `416cdbe2-0291-4b0c-a386-2587bdc25c6b`，100%。
- 生产site：`restorephoto-site` / `f92f0fcf-412f-4db9-8ba0-5178ee3d1c07`，100%。主控直接Cloudflare API再次回读，证据`docs/qa/r9-master-live/versions.json`。

### 已验收任务与证据
- SEO只读`t_b17ba4bc` DONE；前端`t_abcb1e95`、后端`t_fb753e52`实现已合并、部署。
- 原独立QA`t_c852b97d`发现的OAuth别名重入与Cookies贴边两项P1，经R3/R2返修、后继独立QA`t_207a932d` run368关闭；后继卡为官方不能重开done卡后的单一复验，并非重复活跃任务。
- 独立本地QA：Worker189/189+SQLite三组、Web48套654/654、site53/53、认证Chrome16场景、workerd66矩阵、40页面视口组合；主控本轮亲跑alias56/56并校验158个受保护文件hash不变、像素查看手机首页/Cookies。
- 正式发布`t_78f40261` run369，suyy-front，已DONE。单次dispatch的`HERMES_YOLO_MODE=1`经PID2674865精确任务cmdline/environ核验；未改全局或其他profile。API/site先dry-run再deploy/status，绑定及旧checkout补丁保持。
- 发布者生产HTTP：10页、5跳转、19资产hash、4匿名API、5OAuth安全场景、8 sitemap页、6硬404；Chrome20组合与两套实际任务通过。初次把分析POST误算业务POST的QA误判已保留原证据、纠正后完整复跑exit0，没有改产品蒙混。
- 主控另行亲跑正式域14 HTTP、16已hydrated页面视口组合，390×844/1280×900，首页滑杆真实状态、图片、Cookies边距、canonical/index、sitemap与未知404通过；18张线上截图，无pageerror。
- 主要报告：`docs/qa/r9-final-independent-qa-r2.md`、`docs/qa/r9-production-release.md`、`docs/qa/r9-master-production-acceptance.md`。
- 发布证据包`docs/qa/r9-production-evidence.tar.gz`实际6,837,707字节，主控校验archive SHA与82项manifest均一致；不提交Chrome/secret/证据tar。

### 真实边界与唯一真人步骤
- 正式八个公开页已index,follow；账户/FAQ/错误/API不放开。API/site workers.dev及preview_urls继续禁用；未为验收开临时域。API现有payment/provider/Google状态保持，不新增收费路径或真实模型开销。
- 主站既有Cloudflare Beacon42次回执204，证明端点接收；不证明后台归因/搜索收录。粗来源字段、UTM与已有验证分析内容未被关闭，static direct不作为归因成功。原模型历史request_id空缺、CWV、真实付款/修复成功仍不虚报。
- hunter唯一真人步骤：打开https://restorephoto.org/pricing/ → Sign in with Google → 本人完成账户/同意/必要密码OTP/CAPTCHA → 确认返回原页，刷新仍登录，退出后可重试。本轮无需付款或上传客户照片。
- 已验证线上合法begin/state/PKCE/cookie形状和取消/错误恢复，未跟进Google登录，不能当作真人E2E。
- 本轮没有外发帖子、客户照片上传或扣款；没有改用户VNC浏览器；发布worker已清理本轮临时浏览器。Kanban本板ready=0/running=0；历史9 todo/26 blocked未复活，不冒称整个历史板无遗留。
- 本轮接棒cron仅删除指定`RestorePhoto 已授权优化部署接棒`，ID `a1f236c75163`；其他cron保持。删除回执以本次Kanban主控验收评论为准。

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
