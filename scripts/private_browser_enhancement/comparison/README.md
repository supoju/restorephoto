# 私有整照基准与匿名对照

这里是独立实验，不接站点、修复接口或计费。只使用 `lite/sources.json` 固定的 Commons 档案及其派生输入。没有用户路径、模型 URL 或上传入口。浏览器请求由 Playwright 的内存白名单处理，不启动预览服务器。不要把实验目录放进静态资源或部署包。

## 当前证据边界

仓库提供的 `registry/candidates.json` 白名单和 `index.mjs` 审核摘要表均为空。指定轻量文件尚缺模型卡摘要、原作与转换授权及已核实的张量契约；Real-ESRGAN x4plus 尚缺发布权重及导出授权、可验证 ONNX 与转换记录；高通编译包没有独立协议；腾讯人脸链路和依赖未核准。因此当前不能执行这些权重。代码不会以模型名、代码许可、手填开关或轻量私有审核替代统一准入。普通缩放独立于模型和 ORT，可在公共领域输入准备完毕后单独留下实测记录，但不构成模型对照。

`old-photo-demos.ts` 为合成输入；`restoration-examples.ts` 和 `assets/home-refresh/face-portrait-provenance.md` 没有证明示例源文件与该批次派生输入 SHA-256 相同及适用授权，故不导入任何现有修复结果。将来须先审阅来源、使用许可、输入与原始输出摘要及同图运行记录，再单独加入受审阅的配对清单；没有任意本地结果导入口。

本目录不附带运行结果或人工评分。没有报告不能推断成功、失败率或画质。桌面、手机、模拟、模型大小、内存及拼缝均须以实测记录为准。

## 复跑

在本目录使用 Node 20+、CPython 3.11 和 `lite/README.md` 创建的独立虚拟环境及 Chromium。先按轻量说明完成公共档案准备与人工核对，注意缓存里的来源文件实际为 `portrait.json`、`group.json`，输出目录才是 `*-source.json`。如果模型下载被阻塞，仍可仅准备公开档案：在 `lite` 目录运行 `python -c "import prepare as p; p.CACHE.mkdir(exist_ok=True); p.download_sources()"`，确认两份来源元数据、档案身份和公有领域依据后返回本目录。不使用客户照片或其他替换输入。

```sh
. ../lite/.venv/bin/activate
node gate.mjs list
python -m unittest test_comparison
python benchmark.py --device desktop --label lab-host
python benchmark.py --device emulated --label lab-host
```

每次输出一个 `runs/<UTC>-<device>/`。退出码 2 表示阻塞或不完整，仍请查看 `run.json` 和 `report.md`。普通缩放单独成功不会报告完整轻量对照。只有准入、模型字节和契约验证通过的方法才进入浏览器。高清候选缺少或失败时不会取消其他方法。批准模型的登记、摘要锁定和许可证证据按 `registry/README.md` 维护；轻量还需 `lite/review.json`、卡片和固定提交，版本字段须为该提交 SHA。其他核准的自包含 ONNX 只放在本目录 `.cache/`，文件名与登记完全一致。运行时用轻量目录的已校验 ORT 发行文件。浏览器适配器目前仅实现已核实的 `layout=NCHW, dtype=float32, colorOrder=RGB, normalization=[0,1], tile=[256,256], context=16, padding=replicate, stitch=overlap-crop, scale=4`，输入输出名必须准确。不同契约先新增受审阅的适配器，不能据推测设置参数。

桌面记录的是本机无头 Chromium，不声称一定为物理宿主。模拟只改变视口、触控和像素比，不模拟手机 CPU 或内存。真机用单独、已授权的 Android 测试手机和干净 Chrome，操作者核验实机后，通过 USB 将 Chrome 调试接口仅转发到本机回环端口；不要连接个人浏览器或远程网络端口。例如本机端口 9222：

```sh
python benchmark.py --device phone --label '实际机型及系统版本' --physical-phone-confirmed --cdp-port 9222
```

连接使用独立上下文，不复用已有标签页，不关闭手机浏览器。若移动端 CDP 不支持创建隔离上下文或路由拦截，则保留阻塞原因，不改用开放服务或冒充真机。完成后关闭 USB 调试转发。手机型号由操作者确认，UA 与触控信息只作辅助证据。不同运行之间比较前先核对同一输入摘要、运行时和权重版本。各运行单独出表，不合并不同设备的延迟。

## 证据、盲评和重建

`run.json` 按尝试保存，`inputs/` 含原档、来源元数据、派生参数和输入；原始 PNG 不经二次处理。`registry.json` 保留准入快照，轻量审核记录和模型卡随获准运行留存。新上下文首次和同一会话暖次分别统计；首轮失败不补造暖次。分母仅为实际结束的尝试。缺失内存为 null，JS 堆快照不能代替 WASM 或进程峰值。`running` 表示可能中断，不计为成功。查看 `report.md`、`summary.json` 和逐次原始数据，不要将几何正确当成视觉无缝。

只把 `blind/` 的无方案标签 PNG 和空白 CSV 交给独立评分者，保持私有。每张图左侧为原输入原像素，其余为同一输入首次成功的完整 4 倍输出，按固定种子和输入摘要生成稳定顺序，100% 查看；仅有单个方法时不生成伪对照。不要给评分者 `private/mapping.json`、运行记录、报告或命名原图。评分前不得查看映射。评分者使用匿名代号填 `reviewer`，各项填整数 1–5 或留空：`similarity` 脸部与输入相似度（高好），`falseDetail` 无依据假细节（低好），`qualityGain` 相对输入的可辨画质增益（高好），`seams` 可见拼接伪影（低好）。无法判断留空，不以中间值代替。可在 `comment` 记录位置和依据，不写个人信息。保留原始回收表，将相同表头的实际评分合并到运行目录 `ratings.csv`，每人每面板每位置一行。重建不会改写评分文件；未评分项无均值。分数是主观观察，并非身份鉴定。

```sh
python report.py <运行目录名> [其他运行目录名]
```

重建时校验来源声明、输入和原始 PNG 摘要、尺寸、阶段及映射一致性；若证据变化停止而非重新绑定旧评分。`runs/` 默认忽略，须在受控私有实验存储中完整保留，禁止发布或连同权重进入生产构建。不要提交调试凭据、模型、浏览器或依赖缓存。
