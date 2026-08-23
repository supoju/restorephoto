#!/usr/bin/env python3
"""prd-owner-review.md 验证报告生成器。

检查：
1. 6 项 Owner 反馈全部出现且符合要求；
2. canonical validate_prd.py 通过；
3. 正文不出现版本叙事噪声；
4. 必要结构 token 存在。

用法：python3 scripts/prd-owner-review-checks.py docs/prd/prd-owner-review.md
"""
import pathlib
import re
import subprocess
import sys

REPORT_PATH = pathlib.Path(__file__).resolve().parent.parent / "prd-owner-review-validation.md"
PRD_PATH = pathlib.Path(__file__).resolve().parent.parent / "prd-owner-review.md"
CANONICAL_VALIDATOR = pathlib.Path(
    "/root/.hermes/profiles/suyy-pm/skills/product-definition-prd/scripts/validate_prd.py"
)

# 6 组 Owner 反馈 — 每组必检的"出现 + 关键术语"
OWNER_GROUPS = {
    "1_buried_points_vs_metrics": {
        "label": "埋点设计 vs 分析/验证指标",
        "must_appear": [
            r"埋点设计",
            r"分析\s*/\s*验证指标|分析.*验证指标",
            r"事件字典",
            r"landing_view|upload_started|moderation_(?:passed|rejected)",
            r"face_detection_(?:succeeded|failed)",
            r"generation_(?:started|succeeded|failed)",
            r"preview_viewed|compare_interacted|download_(?:clicked|completed)",
            r"pricing_viewed|checkout_started|purchase_completed",
            r"delete_(?:requested|completed)",
            r"禁止.*图片|禁止字段|禁止上传图片",
            r"隐私.*safe.*外部来源|privacy-safe.*外部来源",
            r"Organic\s*/\s*Referral\s*/\s*Social\s*/\s*Direct",
            r"漏斗公式|funnel.*formula|landing_to_upload|preview_to_paid",
            r"willingness_to_pay",
            r"EVID-018\s*=\s*REJECTED",
        ],
        "must_NOT_appear": [
            r"EVID-\\d+\\`HYPOTHESIS\\`",  # v3 语法错误：反向引号嵌套
        ],
    },
    "2_nsfw_method": {
        "label": "NSFW / 违法内容方法",
        "must_appear": [
            r"NSFW|sexual|violence",
            r"fail-closed|fail\s*-\s*closed",
            r"OpenAI.*omni-moderation-latest|omni-moderation-latest",
            r"moderation\s+endpoint.*免费|moderation endpoint.*free|moderation endpoint 是免费",
            r"ChatGPT Plus.*不.*包含.*API|ChatGPT Plus.*不.*API",
            r"API\s*key|API\s*项目",
            r"Plus.*账号.*额度|Plus\s*账号\s*额度",
            r"CSAM|未成年人.*CSAM|未成年",
            r"abuse\s+report|abuse report",
            r"速率限制|rate\s*-\s*limit|rate\s+limit",
            r"合法执法请求|法律请求流程",
            r"fal-ai/imageutils/nsfw|imageutils/nsfw",
            r"P0\s*必需|不是.*P0\s*必需",
            r"边界.*人工复核|受限人工复核",
            r"被拒原图|拒绝.*原图",
        ],
        "must_NOT_appear": [
            r"可以.*Plus.*账号.*额度.*调用|用 Plus\s*账号.*额度.*调用\s*moderation",  # 误以为 Plus 含 API 额度
        ],
    },
    "3_model_frozen_codeformer": {
        "label": "模型冻结 = fal-ai/codeformer",
        "must_appear": [
            r"fal-ai/codeformer",
            r"P0\s*执行候选|执行候选",
            r"FAL_KEY.*不得进入浏览器|FAL_KEY.*不得.*客户端|FAL_KEY\s*不得.*浏览器",
            r"fidelity",
            r"upscale_factor",
            r"aligned",
            r"only_center_face",
            r"face_upscale",
            r"seed",
            r"Faithful\s*/\s*Balanced\s*/\s*Creative",
            r"USD\s*0\.0021|0\.0021\s*/\s*megapixel|\$\s*0\.0021",
            r"476.*512\s*×\s*512|476.*512.*restoration",
            r"敏感性估算|敏感性.*估算",
            r"按输出像素|按.*输出.*像素",
            r"CodeFormer.*许可证|CodeFormer.*LICENSE|non-commercial\s+use\s+only",
            r"sczhou|商业.*权利|商业\s*权利",
            r"书面澄清|书面授权|书面.*澄清",
            r"billable_MP|0\.002202|0\.008808|0\.035232",
            r"假设按输出像素",
        ],
        "must_NOT_appear": [
            r"最终模型.*未.*知|最终模型.*未定|model.*待选|TBD.*model",
        ],
    },
    "4_seo_ops_resources_index": {
        "label": "SEO 文件与 index 解释（机器可读资源 vs HTML 页）",
        "must_appear": [
            r"机器可读资源|机器.*可读.*资源",
            r"robots\.txt",
            r"sitemap\.xml",
            r"llms\.txt",
            r"HTML\s*页面\s*noindex|HTML\s*页面.*noindex|HTML\s*页\s*noindex|HTML\s*页面.*noindex",
            r"HTML\s*页面?\s*`?index\s*/\s*noindex`?|index\s*/\s*noindex",  # 必须出现 "index/noindex" 这个开关术语
            r"临时预览域|预览域",
            r"正式域",
            r"GSC.*Bing|GSC\s*/\s*Bing",
            r"放开 index|放.*开\s*index|正式公开索引",
            r"noindex",
            r"私有.*账户\s*/\s*API\s*/\s*历史|私有.*账户.*API.*历史|私有账户.*API.*历史页",
        ],
        "must_NOT_appear": [
            r"robots\.txt.*永久.*noindex|sitemap\.xml.*永久.*noindex|llms\.txt.*永久.*noindex",
            r"robots\.txt.*永远\s*noindex|sitemap\.xml.*永远\s*noindex|llms\.txt.*永远\s*noindex",
        ],
    },
    "5_forbidden_synonym_explained": {
        "label": "禁止同义 / 薄页 / 营销 landing 路由白话解释",
        "must_appear": [
            r"白话解释|白话",
            r"关键词蚕食|蚕食",
            r"近义关键词.*复制多张|近义关键词|近义.*关键词",
            r"/face-restorer",
            r"/face-photo-restore",
            r"/restore-old-face-photos",
            r"P0\s*由\s*/\s*承接|由\s*/\s*承接|/.*承接.*Do",
            r"Do\s*意图|Do.*意图",
            r"SEO\s*Gate|SEO Gate",
            r"独立用户任务|独立.*用户.*任务",
            r"独立搜索意图|独立.*搜索意图",
        ],
        "must_NOT_appear": [],  # 不强制禁止；规则已通过 must_appear 中的"白话解释" / "禁止.*同义.*薄页" 等条款覆盖
    },
    "6_decision_clearance_layered": {
        "label": "关键决策清单分层",
        "must_appear": [
            r"关键决策清单|关键决策",
            r"分层|分层",
            r"G1.*必答|G1\s*必答",
            r"FUTURE_NOT_BLOCKING_G1",
            r"每次.*Owner\s*显式|每次必须.*Owner\s*显式|每次\s*必须.*显式",
            r"专业团队先起草.*Owner\s*后确认|专业团队.*起草.*Owner.*确认",
            r"已明确.*不再询问|不再询问",
            r"P0\s*模型.*fal-ai/codeformer",
            r"商业上线许可.*合规\s*Gate|商业.*许可.*合规.*Gate",
            r"域名购买",
            r"真实支付",
            r"生产部署",
            r"DNS",
            r"开启 index",
            r"真实用户照片",
            r"外部发布|外部.*发布",
        ],
        "must_NOT_appear": [
            r"所有决策.*现在.*Owner|所有决策.*都要\s*Owner",
        ],
    },
}

# 版本叙事噪声 — 这些术语不应在 prd-owner-review.md 正文出现
# 注意：合法领域语境（如"Apache-2.0 旧版本"指 LICENSE 历史）不计入噪声
VERSION_NARRATIVE_NOISE = [
    r"上一版",
    r"\bv\d+\s*-\s*\d+\s*保留\b",  # "v1-v7 保留"
    r"v1\s*/\s*v2\s*/\s*v3\s*/\s*v4\s*/\s*v5\s*/\s*v6\s*/\s*v7",
    r"取代关系",
    r"本版修复",
    r"修改记录",
    r"曾经错误",
    r"审计历史",
    r"不被删除\s*/\s*不被重命名",
    r"不重命名",
    r"历史修复叙事",
    r"修复历史",
    r"已被.*否定|否定的候选|已被否定的候选",
    r"\bv7\s*修复\s*v6",
    r"\bv6\s*修复\s*v5",
    r"\bv5\s*修复\s*v4",
    r"\bv4\s*修复\s*v3",
    r"\bv[1-9]\s*修复\s*v[1-9]",
    r"\bv[1-9]\s*维持",
    r"\bv[1-9]\s*新增",
    r"修复项\s*/\s*负面探针",
    r"探针\s*#\s*[a-zA-Z0-9]+",
    r"durable\s*probe",
    r"isolated\s*mutation",
    r"负面探针",
    r"修复.*残留",
    r"取代\s*关系",
    r"修复\s*v\d+.*缺陷",
]

# 必要结构 token（与 canonical validate_prd.py 一致）
REQUIRED_STRUCTURE_TOKENS = {
    "NOT-DO": [r"NOT-DO"],
    "首页 IA": [r"首页 IA", r"home IA", r"homepage IA", r"页面\s*/\s*屏幕\s*/\s*状态矩阵"],
    "SEO 页面矩阵": [r"SEO\s*页面矩阵", r"page matrix", r"页面矩阵", r"页面\s*/\s*屏幕\s*/\s*状态矩阵"],
    "交付物": [r"交付物", r"Deliverables"],
    "验收清单": [r"验收清单", r"Acceptance checklist"],
    "下游交接": [r"下游交接", r"Downstream handoff"],
}


def run_canonical() -> tuple[bool, str]:
    if not CANONICAL_VALIDATOR.exists():
        return False, "canonical validator not found"
    proc = subprocess.run(
        ["python3", str(CANONICAL_VALIDATOR), str(PRD_PATH)],
        capture_output=True,
        text=True,
        timeout=30,
    )
    return proc.returncode == 0, (proc.stdout + proc.stderr).strip()


def main() -> int:
    text = PRD_PATH.read_text(encoding="utf-8") if PRD_PATH.exists() else ""
    if not text:
        print(f"FAIL missing PRD: {PRD_PATH}")
        return 1

    results = {}
    overall_pass = True

    # 1. canonical validator
    canonical_ok, canonical_log = run_canonical()
    results["canonical_validator"] = {"pass": canonical_ok, "log": canonical_log}

    # 2. 必要结构 token
    struct_missing = []
    for name, tokens in REQUIRED_STRUCTURE_TOKENS.items():
        if not any(re.search(tok, text) for tok in tokens):
            struct_missing.append(name)
    results["required_structure"] = {
        "pass": len(struct_missing) == 0,
        "missing": struct_missing,
    }

    # 3. 6 组 Owner 反馈
    for group_id, group in OWNER_GROUPS.items():
        must_hits = []
        must_misses = []
        for pat in group["must_appear"]:
            if re.search(pat, text):
                must_hits.append(pat)
            else:
                must_misses.append(pat)
        forbidden_hits = []
        for pat in group.get("must_NOT_appear", []):
            if re.search(pat, text):
                forbidden_hits.append(pat)
        ok = (len(must_misses) == 0) and (len(forbidden_hits) == 0)
        results[group_id] = {
            "label": group["label"],
            "pass": ok,
            "must_hits": len(must_hits),
            "must_misses": must_misses,
            "forbidden_hits": forbidden_hits,
        }
        if not ok:
            overall_pass = False

    # 4. 版本叙事噪声
    noise_hits = []
    for pat in VERSION_NARRATIVE_NOISE:
        m = re.findall(pat, text)
        if m:
            noise_hits.append({"pattern": pat, "count": len(m), "first": text[text.find(m[0]):text.find(m[0]) + 80] if m[0] else ""})
    results["version_narrative_noise"] = {
        "pass": len(noise_hits) == 0,
        "hits": noise_hits,
    }
    if noise_hits:
        overall_pass = False

    # 5. canonical 也要通过
    if not canonical_ok:
        overall_pass = False

    # === 渲染报告 ===
    lines = []
    lines.append("# prd-owner-review.md 验证报告")
    lines.append("")
    lines.append(f"- 验证日期：`2026-08-18`")
    lines.append(f"- 验证对象：`docs/prd/prd-owner-review.md`")
    lines.append(f"- 角色：苏策 / `suyy-pm`")
    lines.append(f"- canonical validator：`{CANONICAL_VALIDATOR}`")
    lines.append(f"- 总判定：{'PASS' if overall_pass else 'FAIL'}")
    lines.append("")
    lines.append("## 1. canonical validate_prd.py")
    lines.append("")
    lines.append("```text")
    lines.append(canonical_log if canonical_log else "(no output)")
    lines.append("```")
    lines.append("")
    lines.append(f"结果：**{'PASS' if canonical_ok else 'FAIL'}**")
    lines.append("")

    lines.append("## 2. 必要结构 token")
    lines.append("")
    if struct_missing:
        lines.append(f"缺失：{', '.join(struct_missing)}")
        lines.append("")
        lines.append("结果：**FAIL**")
    else:
        for name, _ in REQUIRED_STRUCTURE_TOKENS.items():
            lines.append(f"- [x] {name}")
        lines.append("")
        lines.append("结果：**PASS**")
    lines.append("")

    lines.append("## 3. 6 项 Owner 反馈覆盖检查")
    lines.append("")
    for group_id, group in OWNER_GROUPS.items():
        r = results[group_id]
        lines.append(f"### 3.{list(OWNER_GROUPS).index(group_id) + 1} {group['label']}")
        lines.append("")
        lines.append(f"- 必出现正则命中：{r['must_hits']} / {len(group['must_appear'])}")
        if r["must_misses"]:
            lines.append(f"- **缺失**（{len(r['must_misses'])}）：")
            for m in r["must_misses"]:
                lines.append(f"  - `{m}`")
        else:
            lines.append("- 必出现正则：全部命中")
        if r["forbidden_hits"]:
            lines.append(f"- **不应出现命中**（{len(r['forbidden_hits'])}）：")
            for m in r["forbidden_hits"]:
                lines.append(f"  - `{m}`")
        else:
            lines.append("- 不应出现正则：未命中")
        lines.append(f"- 结果：**{'PASS' if r['pass'] else 'FAIL'}**")
        lines.append("")

    lines.append("## 4. 正文版本叙事噪声检查")
    lines.append("")
    if noise_hits:
        lines.append(f"命中（{len(noise_hits)}）：")
        for h in noise_hits:
            lines.append(f"- `{h['pattern']}` × {h['count']}")
            lines.append(f"  - 首次出现上下文：`{h['first']}`")
        lines.append("")
        lines.append("结果：**FAIL**")
    else:
        lines.append("- 无命中：未出现版本叙事噪声术语")
        lines.append("")
        lines.append("结果：**PASS**")
    lines.append("")

    lines.append("## 5. 综合结论")
    lines.append("")
    lines.append("```text")
    lines.append(f"canonical validate_prd.py        : {'PASS' if canonical_ok else 'FAIL'}")
    lines.append(f"必要结构 token                  : {'PASS' if not struct_missing else 'FAIL'}")
    for group_id, group in OWNER_GROUPS.items():
        r = results[group_id]
        lines.append(f"Owner 反馈 {list(OWNER_GROUPS).index(group_id) + 1} ({group['label']})  : {'PASS' if r['pass'] else 'FAIL'}")
    lines.append(f"版本叙事噪声检查                : {'PASS' if not noise_hits else 'FAIL'}")
    lines.append("---")
    lines.append(f"总判定                          : {'PASS' if overall_pass else 'FAIL'}")
    lines.append("```")
    lines.append("")
    if overall_pass:
        lines.append("[DONE_VALIDATED]")
    else:
        lines.append("[FAIL_NEEDS_REPAIR]")

    REPORT_PATH.write_text("\n".join(lines), encoding="utf-8")

    print("\n".join(lines))
    return 0 if overall_pass else 1


if __name__ == "__main__":
    sys.exit(main())
