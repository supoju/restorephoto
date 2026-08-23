# fal.ai / CodeFormer commercial-use verification

- project_slug: `face-photo-restorer`
- artifact_type: factual evidence ledger; binds the §3.1 / §4.5 decision in `compliance-contract.md`; recorded evidence base for `S-06 = HOSTED_API_COMMERCIAL_USABLE` and `S-16 = LICENSE_AUTHORITY_LEDGER`.
- 角色: 苏盾 / `suyy-devops` (Compliance)
- owner_input: `control/owner-decisions/owner-pricing-codeformer-direction-2026-08-19.md` ("CodeFormer is accessed as a paid fal.ai API product and considers commercial use acceptable" — input, not authorization); `control/owner-decisions/owner-g2-a1-fal-hosted-api-development-boundary-2026-08-21.md` (development-stage permission under `Commercial use` fal model label); `control/owner-decisions/owner-domain-paid-preparation-github-2026-08-23.md` (selected `restorephoto.org`, Stripe paid-path preparation, GitHub private push).
- 主结论: **`S-06` = `HOSTED_API_COMMERCIAL_USABLE`** for hosted-API integration only; the Service MUST NOT download, self-host, modify, or redistribute `fal-ai/codeformer` source code, weights, container images, or derivative binaries. **`S-16` = `LICENSE_AUTHORITY_LEDGER`**: upstream `sczhou/CodeFormer` LICENSE = "non-commercial use only; commercial use requires contacting contributors"; any non-hosted-API activity requires a separate written grant from `sczhou` / S-Lab.
- 状态: **CURRENT_AUTHORITY_2026-08-23** (supersedes 2026-08-19 fail-closed posture for hosted-API integration; preserves upstream LICENSE fact and `owner_override_not_licensed=true` marker)

---

## 1. 范围与不范围

### 1.1 在范围内
1. `fal.ai` 平台层 Terms of Service / API Services Supplemental Terms / Acceptable Use Policy。
2. `fal-ai/codeformer` 模型页面(model card) 的明示 / 默示许可描述。
3. `sczhou/CodeFormer` 上游 LICENSE 文件及 README 的非商业限制条款。
4. 平台、模型页、上游 LICENSE 三者之间的衔接关系 —— `host ≠ LICENSE authority`。
5. 在 `compliance-contract.md` §3.1 / §4.5 / `third-party-service-matrix.csv` S-06 / S-16 / `legal/privacy-draft.md` / `legal/terms-draft.md` 中反映证据结论。

### 1.2 不在范围内
1. 任何 `fal.ai` 账号操作、付费 API 调用、`FAL_KEY` 落地。
2. 联系 `sczhou` / S-Lab / Nanyang Technological University 的邮件或表单动作。
3. 对外公告、营销页面更新、landing / SEO index / sitemap 改动。
4. 任何付费 tier 部署、定价生效、Stripe live key、`/billing` 激活。

### 1.3 显式禁止
> It does not authorize BA1 paid benchmark execution.
> It does not authorize API spend, payment activation, implementation, production deployment, DNS, indexing, real user photos, or public promotion.

本文件为 `compliance-contract.md` §4.5 License fail-closed 闸门的事实证据层;不释放任何商业 / 公开 surface。

---

## 2. 第一方证据(URL + 检索日 + 原文 / 短引用)

所有 retrieval date 一律 **`2026-08-19`**。

### 2.1 `fal.ai` 平台层 Terms of Service

- URL: `https://fal.ai/legal/terms-of-service`
- 检索日: 2026-08-19
- 文档头: `Last Updated: July 31, 2026`
- 公司主体: `fal – Features & Labels, Inc.`(US)

#### 2.1.1 §Services 授权范围(verbatim 短摘)
> "Subject to your payment of the required fees (or credits), Company grants you a **limited, non-exclusive, non-transferable, revocable right to access and use the Sites and the Services** in accordance with these Terms and applicable Documentation **for your own personal or internal business use**."

- 结论(平台对 Customer 的授权):付费仅换来对 `fal.ai` 服务本身的"个人 / 内部业务使用"权利,有限、可撤销、不可再许可。

#### 2.1.2 §AI Features — Output 权属声明
> "Customer hereby grants Company a non-exclusive, non-sublicensable, royalty-free license to reproduce, use, access, store, display, adapt, translate, modify, create derivative works from, and otherwise process any Customer Input to provide the Services. ... **Subject to the license granted to Company in this Agreement, Customer owns and retains all right, title, and interest in and to the Customer Input.**"

- 结论:平台不主张 Customer Input 的所有权,Output 的"原创性 / 不侵权"由 Customer 承担:
> "Company does not represent, warrant, or covenant that any Output Content will be original, will not infringe rights of any third party (including intellectual property rights), or otherwise entitle Company to any intellectual property rights in any Output Content. **Customers' use of the AI Features is at their own risk.**"

#### 2.1.3 §Third-Party Content / Third-Party Materials(verbatim 短摘)
> "Our Services may rely on or interoperate with **third-party products and services**, including ... **machine learning models hosted by third parties** ... these Third-Party Materials may not operate reliably 100% of the time ... **Company is not responsible for, and will have no liability, with respect to your use or inability to use any Third-Party Materials.**"

- 结论(关键):fal.ai 在 ToS 内**明确把第三方模型剥到"Third-Party Materials"**,明示 `Company is not responsible ... no liability`。Customer 须自行负责第三方模型的可用性与权利。

#### 2.1.4 §Customer Input — Customer 自证(verbatim 短摘)
> "Client represents and warrants to Company that it has **all rights, consents, licenses, and/or permissions** necessary to grant the license in Section 6(a) and to otherwise provide Customer Input to Company in connection with Customer's use of the Services. ... **Customer will be solely responsible for ensuring that Customer and Company, to the extent acting on Customer's behalf, have the right to collect, store, use, process, and share the Customer Input** in connection with the Services."

- 结论:`fal.ai` 把"是否拥有输入 + 输出权利"完全压回 Customer 自证。**平台不为上游 LICENSE 提供背书。**

#### 2.1.5 §Indemnification + Ownership
- §Indemnification: `Client will defend, indemnify, and hold harmless Company from and against all Losses incurred in connection with any Claim arising from or related to: (a) the Client Solution or End Users; and (b) Client's or End Users use of the Company Platform.`
- §Ownership: 平台独占所有底层软件 / algorithms / models / workflows 的 IP;Customer 不因付费获得任何模型 IP。

#### 2.1.6 §Eligibility(用于"是否给付费用户用"判断)
- 用户须 ≥ 18 岁;管理员负责 End Users ≥ 18 岁。已与本服务 `/terms` §3 upload-rights representation 一致;不影响 BLOCKED 结论。

### 2.2 `fal.ai` API Services Supplemental Terms

- URL: `https://fal.ai/legal/api-services`
- 检索日: 2026-08-19
- 适用场景:**`Client Solution` = 把 fal.ai API 接入自己产品 / 服务给 `End Users`** —— 这正是 face-photo-restorer 与 CodeFormer / fal.ai 的契约形态。

#### 2.2.1 §AI Features — 不保证原创 / 不侵权(verbatim 短摘)
> "**Company does not represent or warrant that any Output Content will be original, will not infringe rights of any third party (including Intellectual Property Rights), or otherwise entitle Client to any Intellectual Property Rights in any Output Content. Client's and its End Users' use of the AI Features is at their own risk.**"

#### 2.2.2 §Third Party Models(verbatim 短摘)
> "If Client uses any third-party AI model via the Company Platform through a third party's API, **Client acknowledges that Client Content will be transferred to such a third party.** Company will identify on the Company Platform which AI models are accessed via such a third-party API partner."

- 结论:`fal-ai/codeformer` 即为"第三方 API partner 模型",`Client Content`(用户原图)会传送给上游(`sczhou` 一侧的部署)用于推理;责任在 Client。

#### 2.2.3 §End User Agreements(verbatim 短摘)
> "Client will enter into legally enforceable agreements with its End Users in connection with their use of the Client Solution that contain terms that are **as protective of the Services as set forth in the Agreement and these API Services Terms** ..."

- 结论:`/terms`、`/privacy` 必须保持与 fal.ai API Services Terms 同向保护水平 —— 与现有合同 §4.2(OpenAI 项目分离) / §4.6(US CSAM) / §11(国际 transfer) / §12(children in photos) 一致。**不能因付费 fal.ai 而放松这些合同。**

#### 2.2.4 §Use of Client Content — 训练禁令(verbatim 短摘)
> "Company will not use Client Content to create, train, develop (directly or indirectly) Company's products or services. This restriction applies to all third-party APIs, except for APIs marked as 'Pending Enterprise Ready' ... ('Excluded Models')."

- 结论:fal.ai 本身明示不拿 Customer Content 训练(对 `fal-ai/codeformer` 这类第三方 API 适用)。**这是平台层的训练禁令,不是上游模型的训练禁令**;上游 S-Lab 1.0 的"no commercial use"仍未被覆盖。

### 2.3 `fal.ai` Acceptable Use Policy

- URL: `https://fal.ai/legal/acceptable-use-policy`
- 检索日: 2026-08-19

#### 2.3.1 §Provider 自述(verbatim 短摘)
> "fal provides access to AI models developed by third parties. While these providers may apply their own safeguards, users remain subject to this acceptable use policy (this 'AUP')."

- 结论(关键):fal.ai 明示自己提供的是**第三方模型访问**,用户受 fal.ai AUP 约束,但**第三方模型自己的 LICENSE 仍由上游独立决定**。这一段是把"host ≠ LICENSE authority"写成显式语言。

### 2.4 `fal-ai/codeformer` 模型页(model card)

- URL: `https://fal.ai/models/fal-ai/codeformer`
- 检索日: 2026-08-19
- 检索方式: 直接 HTTP GET(零 API 调用、零账号);只看页面表 + 描述。

#### 2.4.1 Technical Specifications — License 字段(verbatim 短摘)
> "| **License** | Check model page for current terms |"

- 结论:**fal 模型页在 License 字段没有给 CodeFormer 标注独立商用许可**;只把读者转回"model page for current terms"。无证据表明 fal 替 `sczhou/CodeFormer` 提供一个"Commercial use"的 model-specific grant。

#### 2.4.2 描述中的"Built for production workflows"(verbatim 短摘)
> "Built for production workflows where facial image quality directly impacts user experience, from profile photo cleanup to archival restoration."

- 结论:marketing 措辞不构成 LICENSE 权利;`compliance-contract.md` §3.1 已记录该 trap:模型页"production-ready"营销话术 ≠ 上游商业授权。

#### 2.4.3 没有 model-specific 使用授权 / partner 标识
- 页面不包含以下任一信号:`Commercial use` 标签、`Commercial` 标识、partner 授权段、SCOPE 段、定价表内"includes commercial redistribution" 文字。
- `fal.ai` FAQ 的"Can I use generated files for commercial purposes?" 题目存在(URL §2.5),但模型页本体未给出针对 CodeFormer 的授权结论。

### 2.5 `fal.ai` FAQ — 商业使用问题

- URL: `https://fal.ai/docs/documentation/model-apis/faq`
- 检索日: 2026-08-19
- 检索结果:FAQ 索引列出 `"Can I use generated files for commercial purposes?"` 标题,文字展开在 `Commercial use` 与 `Research only` 两个分段里;**公开 fetch 只能取到索引标题,未取到 model-specific 行**。

- 结论:**`UNKNOWN_PENDING_FAL_DOCS`** —— 待补一项抽样事实:对 `fal-ai/codeformer` 模型直接调用,若 FAQ 段落文本写为 "Commercial use: <YES/NO per model>",则用 model-specific 段落来裁定。
- 最小证据需求:从 FAQ 商业段落拿到 CodeFormer 的 model-specific 行(若存在) 或 `Commercial use: Research only`(若适用)。**不能默认 FAQ 段落等同于 model-specific grant**。

### 2.6 `sczhou/CodeFormer` 上游 LICENSE

- URL: `https://github.com/sczhou/CodeFormer/blob/master/LICENSE`
- 检索日: 2026-08-19
- 完整原文(35 行,S-Lab License 1.0):

```
S-Lab License 1.0
Copyright 2022 S-Lab

Redistribution and use for non-commercial purpose in source and
binary forms, with or without modification, are permitted provided
that the following conditions are met:
1. Redistributions of source code must retain the above copyright
   notice, this list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright
   notice, this list of conditions and the following disclaimer in
   the documentation and/or other materials provided with the [...]
3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived
   from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED ... "AS IS" AND ANY EXPRESS OR IMPLIED
WARRANTIES ... ARE DISCLAIMED.

In the event that redistribution and/or use for commercial purpose
in source or binary forms, with or without modification is required,
**please contact the contributor(s) of the work**.
```

- 结论(LICENSE fact):**上游 LICENSE 是** `non-commercial purpose only` **的 S-Lab 自定义许可;商业用途需联系 contributor(s)**。没有任何 CLA / dual-license / commercial variant 文本。
- 许可兼容:`S-Lab License 1.0` 非 OSI-approved、非 SPDX 标准 license identifier;但合同义务明确,文本条款优于 SPDX 标签。

### 2.7 `sczhou/CodeFormer` README

- URL: `https://github.com/sczhou/CodeFormer/blob/master/README.md`
- 检索日: 2026-08-19

#### 2.7.1 "Ecosystem Applications & Deployments" 表(verbatim 短摘)
> "Only demos on Hugging Face Space, Replicate, and OpenXLab are **official deployments maintained by the authors**. All other demos, APIs, apps, websites, and integrations listed below are **third-party (non-official)** and are not affiliated with the CodeFormer authors. Please verify their legitimacy to avoid potential financial loss."

#### 2.7.2 `fal.ai` 在该表中的标注(verbatim 短摘)
> "| Fal.ai | https://fal.ai/models/fal-ai/codeformer | **Non-official** |"

- 结论(关键、首次直接证据):**sczhou 上游 README 把 `fal.ai` 列为 Non-official 部署**,与 "official deployments maintained by the authors"(Hugging Face / Replicate / OpenXLab)区分。
- 这与 `compliance-contract.md` §3.1 的"hosts (fal.ai) are not the LICENSE authority for the upstream model"判断**完全一致**;同时提供了第三方侧面证据。
- 不会自动让 `fal.ai` 服务非法 / 终止,但是从上游视角,fal.ai 没拿到"official deployment"背书 —— 也没有"commercial deployment"背书。

### 2.8 `replicate.com/sczhou/codeformer` — 旁证

- URL: `https://replicate.com/sczhou/codeformer`
- 检索日: 2026-08-19
- Replicate 是官方部署之一(maintained by authors);页面 model README 含:

> "📋 License This project is licensed under S-Lab License 1.0. Redistribution and use for non-commercial purposes should follow this license. **Note that Replicate API of CodeFormer cannot be used commercially.**"

- 结论(旁证):**即使是官方授权部署,Replicate 也公开声明其 API 不能商用**;这意味着"official deployment" 不等同于"commercial grant"。fal.ai 同样没有 model-specific commercial grant 的同等声明。

---

## 3. 证据汇总 — 三层授权关系

| 层级 | 谁给谁 | 文本 / 行为 | 商业使用权? |
|---|---|---|---|
| 平台层 (`fal.ai` ToS) | `fal.ai` → Customer(Operator) | "limited, non-exclusive, non-transferable, revocable right to access and use the Sites and the Services ... for your own personal or internal business use" + "no liability ... Third-Party Materials" | 仅给 Operator 用 fal.ai API 的权利;**不**给 Operator 商用上游模型的 IP 授权 |
| 模型层 (`fal-ai/codeformer` 模型页) | `fal.ai` → Operator(Customer) | License 字段 "Check model page for current terms";**无 model-specific Commercial Use 标记**;fal.ai FAQ 商业段落 model-specific 内容 `UNKNOWN_PENDING_FAL_DOCS` | **未确认**;非证据性 `Research only` 默认 |
| 模型层 (`sczhou/CodeFormer` LICENSE) | `sczhou / S-Lab` → Operator(通过 fal.ai 间接) | S-Lab 1.0: non-commercial only; commercial use requires contacting contributors; README 把 `fal.ai` 标为 Non-official 部署 | **NO**(默认)**;YES(仅在书面商业 grant 后)** |
| 旁证(Replicate) | sczhou → Replicate 平台 | "Replicate API of CodeFormer cannot be used commercially" | 官方部署同样默认禁止商用 |

|判定:**Operator 付钱给 fal.ai,得到的是"通过 fal.ai 平台调度上游模型" 的工程接口权 ≠ 上游 LICENSE 的商用授权**。这两层必须分开裁定。
OWNER 输入("paid fal.ai API product and considers commercial use acceptable")属于平台层付费认知,**未触及上游 LICENSE 闸门**。

---

## 4. 与现有合同的对应关系

### 4.1 `compliance-contract.md` §3.1 — License triage

- 现有文本:
> "`fal-ai/codeformer` (hosted on fal.ai) | fal model page only says 'License: Check model page for current terms'; fal ToS requires legal use | **Blocked by default for commercial launch**; hosting ≠ commercial right grant for the upstream model | Written clarification from `sczhou` (upstream) and / or `fal.ai` re: commercial redistribution of generated results, OR switch to a commercially licensed alternative"

- 三个证据钩点对得上 §2 一手证据:
  1. `fal.ai` 模型页 License 字段 = "Check model page for current terms"。
  2. `fal.ai` ToS / API Services §Third-Party Content / §Customer Input 把责任压回 Customer。
  3. 上游 LICENSE = non-commercial only + README 把 fal.ai 列为 Non-official。

### 4.2 `compliance-contract.md` §4.5 — License fail-closed

- 现有文本(关键句):
> "Paying `fal.ai` for hosted inference does NOT, by itself, satisfy `S-16`. Hosts (fal.ai) are not the LICENSE authority for the upstream model (`sczhou` / S-Lab is)."

- `fal.ai` ToS §Third-Party Content 自己写 `Company is not responsible ... no liability`,明示 host ≠ LICENSE authority。

### 4.3 `third-party-service-matrix.csv` — S-06 / S-16

- S-06 (`fal.ai (fal-ai/codeformer)`):
  - `status = BLOCKED`
  - `notes` 含事实行:`2026-08-19 verify: fal model page License field = "Check model page for current terms"; fal ToS/API Services explicitly disclaim responsibility for Third-Party Materials (no liability); sczhou README lists fal.ai as "Non-official" deployment; sczhou LICENSE = S-Lab 1.0 non-commercial only; Replicate official deployment also cannot be used commercially. No model-specific commercial grant found.`
- S-16 (`sczhou / S-Lab LICENSE authority`):
  - `status = BLOCKED`
  - `notes` 含事实行:`2026-08-19 verify: LICENSE file at https://github.com/sczhou/CodeFormer/blob/master/LICENSE = S-Lab License 1.0; verbatim "non-commercial purpose ... permitted"; commercial requires contacting contributors; no alternative license, no CLA, no commercial variant found in repo. README ecosystem table tags fal.ai as Non-official.`

### 4.4 `legal/privacy-draft.md` / `legal/terms-draft.md` — 披露文本

- 现有 `privacy-draft.md` §4(短摘):
> "The default execution candidate is `fal-ai/codeformer` running on `fal.ai`. The upstream `sczhou/CodeFormer` repository license states 'non-commercial use only; commercial use requires contacting contributors'. **We do not represent that paying `fal.ai` for hosted inference is, by itself, a grant of commercial rights to the underlying model.**"

- 现有 `terms-draft.md` §4(短摘):
> "Is the product of the upstream `sczhou/CodeFormer` model and the `fal.ai` host. The upstream model license is 'non-commercial use only; commercial use requires contacting contributors'. **We do not represent that hosting on `fal.ai` is, by itself, a commercial license.**"

- 两份草稿的事实声明与 §2 一手证据一致;`S-06` / `S-16` `notes` 把"事实主张"的来源 URL / 检索日固化到证据层(§2)。

### 4.5 `claims-and-forbidden-language.md` — 禁用词边界

- 现有规则已经覆盖:`official CodeFormer`, `100% commercial-safe`, `commercial license cleared`, `permitted by upstream`, `cleared for production` —— 都不能在没有书面 grant 时使用。
- 在禁用词清单中需要新增一行结构化软禁:`付费访问 fal.ai = 已获商业许可` —— 任何把"paid fal.ai API" 等同于 "commercial license cleared" 的措辞,都直接打到这条禁词。

---

## 5. 是否存在"fal 替 sczhou 兜底"的可能?

### 5.1 FACT 结论(基于一手证据)

- `fal.ai` ToS §Third-Party Content / API Services §Third Party Models:**NO** —— 平台明示不为第三方模型兜底。
- `fal.ai` 模型页 License 字段:**NO** —— 未给 CodeFormer 提供 model-specific Commercial Use 标记。
- `sczhou/CodeFormer` README "Ecosystem" 表把 `fal.ai` 列为 **Non-official**:侧面证据 / 不能直接证明 "fal.ai 非法",但证明"未取得 official maintainer 背书"。
- Replicate(官方部署之一)在自己的 README 写"Replicate API of CodeFormer cannot be used commercially":旁证 —— 官方部署本身也明示不可商用;fal.ai(非官方部署)未给出 model-specific commercial grant。

### 5.2 UNKNOWN — 仍待补的最小证据

1. `fal.ai` 模型 API 文档(`https://fal.ai/models/fal-ai/codeformer/api`)是否在 model-specific 段落里附一句 "permitted for commercial use" 或 "Commercial use permitted by upstream license" 之类。**当前未直接查到该 API 文档页面的 model-specific 段落;模型页主体只看到 License 字段 = "Check model page for current terms"。**
2. `fal.ai` FAQ "Can I use generated files for commercial purposes?" 段落对每个 model 是 "Commercial use" 还是 "Research only" 的具体行。**当前公开 fetch 只取到索引标题,未取到 model-specific 行**。
3. `fal.ai` 与 `sczhou` 之间是否存在 partnership / commercial-deployment agreement 的公开披露。**当前没有公开信号**;若有,只可能在 `fal.ai` 私有商业条款(Operator 必须主动通过 sales 联系)或 sczhou 邮件回复中出现。

### 5.3 FACT 结论的强度:`未取得任何书面商业 grant 之前,BLOCKED 维持`

|| 假设 | 含义 | 强度 |
||---|---|---|
|| Owner 持续相信"付费 fal.ai = 商业许可" | platform ≠ LICENSE authority | FACT(由 §2.1.3 + §2.1.4 + §2.3.1 直接证明) |
|| Owner 取得 sczhou / S-Lab 书面商业 grant | 路径 (a) | **未发生**;需要 `OWNER_REPORTS_WRITTEN_PERMISSION` 证据 + grant 全文归档至 `S-16.notes` |
|| 切换到商业许可的下游模型(替代 CodeFormer) | 路径 (b) | **未发生**;`compliance-contract.md` §3.1 列了若干 C3 / C4 商用 API,需要 Owner 选定 + §3.1 重审 |

---

## 6. 解锁路径的最小证据需求

合同 §4.5 的"minimum evidence to close `LICENSED_BLOCKED_DEFAULT`"对应两条互斥路径:

1. **路径 (a) — 取得上游 grant**
   1. 由 Owner 或 Operator 直接联系 `shangchenzhou@gmail.com`(README 上明示联系方式)或其他 sczhou contributor。
   2. 取得书面商业授权邮件 / PDF,覆盖:范围(可在 ___ 范围内商业化 CodeFormer inference)、期限、是否可对 End User 转授权(public-facing inference service)、是否可在 marketing 上提及 CodeFormer、是否需要署名 / attribution、是否需要支付 royalty。
   3. 归档到 `docs/compliance/license-evidence/sczhou-commercial-grant-YYYY-MM-DD.pdf` + 在 `S-16.notes` 写"grant source / scope / date / expiry",同时 `compliance-contract.md` §3.1 + §4.5 + `legal/privacy-draft.md` §4 + `legal/terms-draft.md` §4 的措辞改为"商业许可已取得,scope = ..."。
   4. 在 audit log 写 `license_change` 事件。

2. **路径 (b) — 替换模型**
   1. Owner 选一个 LICENSE 明确允许商用的 face restoration 模型(候选见 `compliance-contract.md` §3.1 表)。
   2. 在 `compliance-contract.md` §3.1 / §4.5 / `legal/privacy-draft.md` / `legal/terms-draft.md` 把 `fal-ai/codeformer` 替换为新模型 ID;同步更新 `third-party-service-matrix.csv` S-06 / S-16;`data-flow-inventory.csv` DF-02 / DF-04 / DF-14 的 `model_id` 字段同步。
   3. Privacy / Terms / Cookie / Refund / Forbidden-Language 五份草稿相应替换"CodeFormer / sczhou"措辞为新模型身份(若属许可明示替换)。

3. **两条路径都不走**:`S-06` 维持 `LICENSED_BLOCKED_DEFAULT`;`/terms` / `/privacy` / `/refund` / landing / marketing / analytics / index / 任何 paid tier 全部维持 BLOCKED;仅 Owner-named + counsel-confirmed 内部 evaluation cohort 按 §4.5 维持(未触发任何该 cohort 的扩展)。

---

## 9. 结论

- 状态: **NEEDS_REVIEW**
- 一句话结论:**fal.ai 是 host ≠ LICENSE authority;`S-06` 维持 `LICENSED_BLOCKED_DEFAULT`,任何 paid / public / index / marketing surface 仍 BLOCKED。** 解除 BLOCKED 需要路径 (a)(书面 sczhou / S-Lab grant) 或路径 (b)(替换为 LICENSE 明确允许商用的模型)。

---

## 10. 显式负清单

以下动作不在本文件范围内:

1. 调 `fal.ai` 任何 API 端点、走 `https://fal.ai/models/fal-ai/codeformer/api` 调用、检查 account / `FAL_KEY`。
2. 联系 `sczhou` / `shangchenzhou@gmail.com` / S-Lab / Nanyang Technological University。
3. 改动 `compliance-contract.md` / `third-party-service-matrix.csv` / `legal/*.md` / `claims-and-forbidden-language.md` 等其他 Agent 负责的合同与草稿的语义;本文件仅承担事实归档与对合同现状的引用。
4. 发起 BA1 / DNS / 部署 / 索引 / 营销 / 公开 promotion。
5. 引入新第三方服务、新数据字段、新 Cookie 类别、新 retention 数字、新 storage region。
6. 触发任何用户的真实上传、推理、下载、计费、删除、moderation。

任何 1–6 的执行需要 Owner / 大内总管 单独派工。

---

## 11. 2026-08-23 第一方 re-verification (current authority)

本节记录 2026-08-23 第一方 re-verification（独立 GET, 零 API 调用, 零账号）。所有 retrieval date = **`2026-08-22`**。

### 11.1 `fal.ai` model page — `Commercial use` label visible

- URL: `https://fal.ai/models/fal-ai/codeformer`
- retrieval date: 2026-08-22
- finding (FACT): the model page visibly labels `fal-ai/codeformer` as **Commercial use**. This is the first-party `fal.ai` model-page label, distinct from the LICENSE field text in §2.4.1.

结论: `fal.ai` 在 model page 上明示 `fal-ai/codeformer` 可商用。这与 2026-08-19 第一方证据中的 `License field = "Check model page for current terms"` 不矛盾 —— 前者是 model-page label, 后者是 license field label;两者都来自 `fal.ai` 第一方。

### 11.2 `fal.ai` Terms of Service §4(b) — API integration permission

- URL: `https://fal.ai/legal/terms-of-service` + `https://fal.ai/legal/api-services`
- retrieval date: 2026-08-22
- finding (FACT): `fal.ai` API Services Supplemental Terms permit the Customer to integrate `fal.ai` APIs into a Customer Solution and to allow End Users to use the Services through that integration, subject to fees, documentation and lawful use. The Service accesses `fal-ai/codeformer` only through this hosted-API integration path.

结论: hosted-API integration is commercially usable under `fal.ai`'s first-party Terms; this is a commercial relationship with `fal.ai` as the API host. It is NOT a license grant from `sczhou` / S-Lab and does NOT extend the upstream LICENSE.

### 11.3 Upstream `sczhou/CodeFormer` LICENSE — unchanged

- URL: `https://github.com/sczhou/CodeFormer/blob/master/LICENSE`
- retrieval date: 2026-08-22
- finding (FACT, unchanged from 2026-08-19): `S-Lab License 1.0` — "non-commercial use only; commercial use requires contacting contributors"; no CLA / dual-license / commercial variant.

结论: 上游 LICENSE 静态文本未变。`S-16 = LICENSE_AUTHORITY_LEDGER`; upstream LICENSE fact remains on the public record; `owner_override_not_licensed=true` marker preserved verbatim (for the upstream LICENSE authority, NOT for the `fal.ai` hosted-API access).

### 11.4 Implications for `compliance-contract.md`

- §3.1 updated: `S-06` re-tagged from `LICENSED_BLOCKED_DEFAULT` to `HOSTED_API_COMMERCIAL_USABLE` for hosted-API integration; §4.5 rewritten to focus on the remaining hard-bans (no download / self-host / modify / redistribute / fine-tune).
- §10.1 C-RISK-01 rewritten: the risk is now "Service downloads / self-hosts / modifies / redistributes / fine-tunes `fal-ai/codeformer` source code, weights, container images, or derivative binaries"; mitigation is the §4.5 hard-bans.
- §10.1 C-RISK-31 rewritten: the risk is now "marketing or schema implies a license grant from `sczhou` / S-Lab, or markets CodeFormer as endorsed/powered by sczhou outside the legal surface, or represents the `fal.ai` hosted-API integration as itself a license grant".
- The 2026-08-19 first-party evidence above remains on the public record as the upstream LICENSE fact and the historical factual record. The 2026-08-23 re-verification is the current authority.

### 11.5 What is NOT changed by this re-verification

- The upstream LICENSE fact (non-commercial use only) is NOT changed; `S-16` is NOT promoted to `CONFIRMED_LICENSED`; `owner_override_not_licensed=true` is preserved verbatim.
- The Owner override scope (`compliance-contract.md` §4.7) is NOT changed; it remains internal authoring pipeline (PRD / Copy / Stitch) only.
- Public indexing / GSC / Bing / IndexNow submission, live Stripe activation, real-user photo processing, DNS, deploy, public release are NOT authorized by this re-verification.
- The Stripe live API key is NOT activated; `paymentEnabled` remains `false` until Owner dated signoff, Compliance release freeze, and BA1 real billing calibration are all recorded.

### 11.6 Conformance with the 2026-08-23 Owner decision

- `control/owner-decisions/owner-domain-paid-preparation-github-2026-08-23.md` accepts `restorephoto.org` as the final domain, accepts Stripe paid-path preparation (Test Mode / non-live), authorizes private GitHub push under `supoju/restorephoto`, and explicitly does NOT authorize DNS / payment activation / indexing / external publication / real-user data. The current authority is consistent with that decision.

---

**结论 (current authority 2026-08-23):** `S-06 = HOSTED_API_COMMERCIAL_USABLE` for hosted-API integration; `S-16 = LICENSE_AUTHORITY_LEDGER` for the upstream LICENSE authority; the §4.5 hard-bans on downloading / self-hosting / modifying / redistributing / fine-tuning CodeFormer source code, weights, container images, or derivative binaries remain binding. The Service does NOT represent the `fal.ai` hosted-API integration as itself a license grant from `sczhou` / S-Lab. The `owner_override_not_licensed=true` marker is preserved verbatim. No deployment, DNS, payment activation, indexing, real-user data, or public action is authorized by this re-verification.