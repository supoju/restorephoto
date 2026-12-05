# 素材调用纠正与预算记账

首次原生 image_generate 未显式选择模型，随后首轮脚本传入了不在Hermes image工具allowlist中的 `openai/gpt-image-2` 别名。工具静默回落默认 `fal-ai/flux-2/klein/9b`；因此首批共4张图全部 audit-only，不可进入本次素材清单，首轮json中的请求模型标签不是实际执行证据。

现已核实 image_generation_catalog.py，使用准确 allowlist key `fal-ai/gpt-image-2` 并在启动前assert。新权威输出独立写 assets/home-refresh/gpt-image2，最多3次来源生成，随后最多3次fal restoration。不修改全局配置，不自动重试。此前4次是非预期消耗，保留为事故记录，不冒充正确生成；按工具标价的成本估算不等于提供商账单。总量上限本次更正为7次来源调用（其中4次不可用）+3次实际修复调用，不再为质量多轮重抽。
