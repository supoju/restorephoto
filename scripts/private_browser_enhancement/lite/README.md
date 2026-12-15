# 私有整照增强对照

仅在本目录操作，使用 CPython 3.11。不是正式站入口，不开监听端口，不需要生产环境变量、用户文件、上传、修复服务或付费接口。Playwright 拦截虚拟回环源的全部请求，只提供内存白名单中的 GET，其他请求拒绝。依赖、浏览器、模型均留在本目录。不要把目录映射到公开静态服务。

```sh
python3.11 -m venv .venv
. .venv/bin/activate
python -m pip install --no-deps -r requirements.txt
PLAYWRIGHT_BROWSERS_PATH="$PWD/.browser" python -m playwright install chromium
python -m unittest test_guards
python prepare.py
```

`prepare.py` 依次获取 Hugging Face 固定提交的模型卡与指定文件、npm 的 onnxruntime-web 1.20.1 浏览器发行包、Commons 档案元数据与原图。只解出三个运行文件，核验 npm 发布包 SHA-512。下载错误在 `.cache/preparation.json`，不能当作模型实测失败。模型卡必须在文件名所在行或紧邻的同一段落提供唯一完整 SHA-256，且与 LFS 摘要及实际文件相同；格式不支持时停下人工检查，不以 LFS 或本地计算值代替模型卡声明。

## 首次审核（不可跳过）

查看 `.cache/card.md`、`.cache/model.json` 和两份 `.cache/*-source.json`。逐一打开原始引用，核对图像身份、档案信息、公有领域声明及适用范围。清单是待核实的候选，不是已经取得的权利证明。若条目失效或依据不符，先修正清单并重新下载，不换用站点或客户图片。

```sh
cp .cache/review-template.json review.json
```

在 `review.json` 填写原作作者、原始发布页、原权重许可及依据 URL、转换者完整署名、转换权重许可及依据 URL。不要将代码许可推及权重。将模型卡或上游文档关于 RGB、0–1、float32、NCHW、输入 1×3×256×256、输出 1×3×1024×1024 的证据原文及链接记入 `specEvidence`。仅在实际核实上述契约且获准私有评估时将两个布尔值设为 true。保留自动填写的两个摘要；任何变更都须重新审核。不能确认则不执行。运行时还会核对输入输出数量、实际推理张量及浏览器端收到的权重摘要。原作者、转换者及许可未核实时不预填猜测值。

```sh
python run.py
```

复跑可沿用已审核的缓存，不需重新联网。`runs/<UTC>/run.json` 按尝试落盘，保留失败原因；`inputs/` 保存原图、来源依据、参数、派生输入和摘要。压缩组使用同一张单人旧照缩放后确定性模糊与 JPEG 编码，并非第三张独立档案。每个输入、方法和阶段各保存一张完整 PNG。新浏览器上下文首次计时含模型加载和会话初始化，热运行复用内存会话，不代表硬盘缓存或公网下载；两者都含输入解码和 PNG 导出。每种组合只有一次首次、一次热运行，失败率按实际尝试统计。首次失败后跳过热运行。浏览器无响应被外部终止时最后一条可能仍为 running，不算成功。

轻量版步长 224，左右上下各取 16 像素上下文，相邻块重叠 32；整图外复制最外侧像素，输出各裁 64 像素，再按剩余有效宽高落位。开始计时前以 229×237 坐标图逐像素检查边缘和跨块位置，测试图不进入输出。普通缩放为 Canvas2D 高质量插值，非人脸修复。覆盖与透明度校验不能证明模型无视觉接缝；需另行盲评。记录中的 JS 堆快照不是进程内存峰值。没有手机数据时不推算。

后续候选通过 `experiment.js` 的 `candidates` 注册异步工厂，返回 `{contract, render(ImageData), release()}`；`render` 返回 `{image, tiles, written}`，整图输出必须同为 4 倍。为新权重单独实现审核及摘要校验，在 `run.py` 的方法列表和内存白名单接入，不复用其他权重许可。不要提交 `.cache`、浏览器、虚拟环境或模型；保留审核记录和已确认可存档的实验结果。当前源码不附带任何实测结果。
