# 首批场景页证据与路由合同

## 研究结论（总管亲自复核）
公开搜索记录见search-results.json（4组query）；本轮重新打开并读取了Imglarger、PhotoScanRestore、Pixelbin、Sparkpix的实际页面，以及fal官方API文档、美国国家档案馆的照片保管指南。付费关键词工具的volume/KD/CPC/趋势未知，不补造数字；公开搜索结果只证明实际任务措辞与替代页面形态，不证明搜索量、可获得排名或转化收益。

- scratches: query `repair scratched old photo online`；Imglarger /repair 与 PhotoScanRestore /old-photo-repair 实际提供损伤修复流程，并明确大缺失区域限制。我们实际接入fal photo-restoration且remove_scratches参数已启用；有真实对应输入/输出演示，但未开展新的损伤专项质量试验。进入有边界的场景页，不保证移除每条划痕。
- faded: query `restore faded old photographs`；Pixelbin old-photo-restoration实际讨论褪色/颜色/对比度任务，NARA解释真实染料褪色、偏色与光照危害。我们整照模型在适用彩色输入上启用fix_colors，但不能找回原色或保证颜色准确。不推广未上线的独立上色/手调控制。
- wedding: query `restore old wedding photographs`；Sparkpix有独立婚照恢复任务页，证明用户任务存在，不采纳其历史颜色准确、服装细节必然恢复等未经证实宣传。我们已有带provenance的虚构婚照输入和真实fal输出，复用时标明演示/非客户照片。
- torn: 观察池。本轮不做第四页：缺失脸部/主要区域的事实恢复不可保证，与泛损伤页重复且易夸大能力。

## SEO/IA裁决
首批只做3页：
1. /restore-scratched-photos/ — 处理可见划痕与扫描瑕疵；独有损伤适用性/审查清单/FAQ。
2. /restore-faded-photos/ — 褪色、偏色、层次对比度；独有原色未知/保管/比较建议。
3. /restore-old-wedding-photos/ — 婚照准备、双方表情/礼服背景细节核查、单张试用后再分配相册积分；不宣称批量已实现。

三页都运行已有Old Photo Restoration上传组件，并提供唯一的场景内容、真实成对演示与免责声明，不新增specialized model/mode。与首页通用工具定位分离。把现有 /restore-old-family-photos/ 元数据回归家庭/多人合照任务，避免继续用“Repair Faded Photos”与新褪色页争同一意图。

## 产品/内容合同
- 复用旧工具的权限、显式确认、Google免费资格、4K实际输入政策、1/4积分、失败/unknown保护、24小时照片访问规则；不改API/支付/队列/原图/后台记录。
- 引用NARA只支持物理原件处理建议，不借机构权威背书AI修复效果。无“恢复原貌/准确原色/完美人脸/印刷质量保证/即时或一分钟完成”承诺。
- 复用OLD_PHOTO_EXAMPLES中3组成对素材；所有Before为虚构合成输入，After为对应真实模型输出，非客户照片，非为本轮新跑质量试验。新增页不是新增效果实测。
- each-route单H1、自canonical、相同SSR/客户端渲染与可用上传、FAQ schema与可见FAQ一致。
- 同步entry-server/client、Worker公开路径/动态sitemap、llms；保留静态预览noindex与真实404。Home/Guides/Examples/既有family页/新页互链，指向Face Enhancer、Examples和Pricing算价器，不制造孤页。
- 已有16URL公开sitemap作为本轮基线。没有可回读的GSC/Bing曝光/点击基线，本轮不宣称索引或排名效果。Owner已授权首批SEO页上线；不发目录、外链或重启定时任务。

## 亲自复核来源
- https://imglarger.com/repair
- https://photoscanrestore.com/old-photo-repair
- https://www.pixelbin.io/ai-tools/old-photo-restoration
- https://sparkpix.ai/aitools/restore-wedding-photos
- https://fal.ai/models/fal-ai/image-apps-v2/photo-restoration/api
- https://www.archives.gov/publications/prologue/2015/fall/handling-photos.html
- 本地apps/worker/src/fal-photo-restoration.js、old-photo-geometry.js及apps/web/src/lib/old-photo-demos.ts；素材来源台账assets/home-refresh/gpt-image2/manifest.json。
