# 今天铲到啥 · 玩法验证记录

## 网页 0.2.11 手动选择 2D

Windows Chrome 150，SwiftShader，390 × 740 触屏模拟。使用本地生产包拦截资源请求。0.2.10 暂停 scene.js 传输 5.5 秒后未经操作进入 2D。新版先暂停 scene.js 8.4 秒，恢复后再暂停 cat-model.js 15.6 秒。两次观察均停在等待页，恢复后首次可见状态为 3D 和 Cat2。单文件入口带金色豹纹来访记录时，第一帧已有正确模型与毛色。

[模型等待](../release-assets/catwait31.png) · [模型失败](../release-assets/fail31.png) · [金色豹纹开场](../release-assets/visit31.png)

分别测试延迟期间手动点「用 2D 打开」、模拟模型下载失败、禁用 WebGL。三种情况下只有点按钮才进入 2D，资源随后到达不会切换。单文件和分文件脚本中均无旧几何猫创建函数。29 项 Node 测试通过。未做手机实机验证，未上传。

网页 ZIP 的 SHA-256 为 `485b4b35c9ecf42be7ab12f65d7f5196a0a61e1fecc17465d886a17280905962`。shared 预检为 REVIEW，提示 WebGL、DOM、资源加载与本地存储。

## 网页 0.2.10 震动与首屏

从本机读取 GitHub Pages 的 0.2.9 单文件入口，内容与旧版 U 盘入口一致。一次 HTTPS 请求返回 200，首字节 3.17 秒，共 5.09 秒，实际传输 2,808,426 字节。这个结果包含网络等待，不代表手机渲染速度。

Windows Chrome 150.0.7871.125，SwiftShader 软件渲染，390 × 740 触摸模拟。以下是本机回环 HTTP 结果，限速时 gzip 每 32 毫秒定时发送 16,000 字节，受系统调度影响。

| 场景 | 0.2.9 | 0.2.10 |
|---|---|---|
| 本地普通开局 | 首屏 0.77 秒，模型 2.00 秒 | 首屏 0.75 秒，模型 1.62 秒 |
| 限速普通开局 | 1.32 秒出现 2D，模型 8.79 秒 | 直接显示 3D，两次首屏约 2.59 和 3.30 秒，模型约 5.63 和 6.64 秒 |
| 限速且已有三花在场 | 等待 17 秒仍未观测到正确 3D 三花 | 两次首个可玩画面均为 Cat2 三花，约 5.59 和 6.03 秒 |

[等待画面](../release-assets/start30.png) · [三花开场](../release-assets/resumed30.png) · [设置和试震](../release-assets/settings30.png)

直接在设置触摸试震，Chrome 的 navigator.vibrate 收到 [160, 110, 180] 并返回 true。旧版只发送 38 毫秒。另查分文件入口的金色豹纹和 lite=1 手动兼容画面。29 项 Node 测试通过。未测试手机马达、实际手机网络与小工具，未发布。参考 [MDN 振动方法](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate) 与 [W3C 振动规范](https://www.w3.org/TR/vibration/)。

网页 ZIP 的 SHA-256 为 `c5d0c72759002ee8e9309e3eed799bfadace336dbad4c4a203bdd858bb353d15`。shared 静态预检为 REVIEW，需关注 WebGL、DOM、资源加载与本地存储。

## 网页 0.2.9 毛色验证

Windows Chrome 150.0.7871.125 使用 SwiftShader 离线渲染[全部 14 款](../release-assets/skins29.png)。试衣间仅有一个小橘，恢复原图后检查了[正面](../release-assets/ginger29.png)。在 390 × 740 窗口使用带昵称的测试存档，检查了[领养卡](../release-assets/first29.png)、[小橘](../release-assets/visit29-0.png)和[三花](../release-assets/visit29-1.png)来访。28 项 Node 测试通过。未做手机实机验证。

Cat2.glb 默认场景内嵌 PNG、模板和打包后模型中的底图都与小橘.png 逐字节相同。对照旧 GLB，其他 557 个数据块完全相同，保留 29 根骨骼、8 段动作。其余 13 张 PNG 在试衣间与原文件一致，网页使用对应新 WebP 副本。

## 网页 0.2.8 与小工具 0.1.1

Windows Chrome 150.0.7871.125，SwiftShader 软件渲染，390 × 740 窗口。28 项 Node 测试通过。网页 3D 检查震动开关、试震和重开存档。用已有昵称的测试存档逐页打开 7 页领养卡，领养最后一只并改名，再模拟访客读档，核对金色豹纹和昵称。另用预览器逐张渲染[新增的 12 张原纹理](../release-assets/skins28.png)。

网页兼容画面和小工具均通过模拟接口走完一次下铲、筛砂和入桶。网页收到 26 毫秒短震、12 毫秒轻震、入桶双震。小工具依次收到 medium、light 和 heavy，低版本不调用。接口成功不代表马达实际震动。未上传。需在创服平台模拟器及 Android、iOS 真机验证短震、陀螺仪干扰、系统设置与触感强度。

小工具产物目录和 ZIP 审计通过，xhs 静态筛查无发现。网页 shared 为 REVIEW，提示 WebGL、存储、DOM 输入与 Three 资源加载。依据 [小工具平台文档](https://miniapp-sandbox.xiaohongshu.com/minitool/doc) 和 [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate)。

| 产物 | SHA-256 |
| --- | --- |
| index.html 或 dist/LitterLoot.html | eedcde3d3cd1aec3d3ccacfcdbefcc3a95e6f42f2d78b7800bc9eb6707b8ca9e |
| LitterLoot-web.zip | 14d6c4328d09053230bde1007ae5e14a12e341d5f45535a1f78ed24d2f0f71b4 |
| LitterLoot-xhs.zip | e0a2a4616e3257ff225c8278a602399b57f53a48d9b36fe55bf5f8e78903e145 |
| Cat-Preview.html | bc0ae6a4008f95b550f0ae01724f2a70a8daad77bc18389dc18b7e5832fc8f89 |

## 网页 0.2.7 改名和倾倒

Windows Chrome 150.0.7871.125，SwiftShader 软件渲染，390 × 740 窗口。单文件入口实际点击「装备 → 领养 → 改名」，保存昵称，刷新后检查显示，再恢复默认。通过[改名](../release-assets/name27.png)与[存档显示](../release-assets/adopt27.png)检查。

在临时检查页固定倾倒时间，查看 12 厘米物品的左右落点。抽查[浅铲单团](../release-assets/pour-single27.png)、[深斗左倾](../release-assets/pour-left27.png)和[深斗右倾](../release-assets/pour-right27.png)。画面中的物品从铲沿上方移出，在桶口范围内错开下落。没有模拟所有可能的接触，也未在手机上验证陀螺仪手感。

规则和体感脚本 25 项通过。shared 静态预检为 REVIEW，无阻断项，提示 WebGL、存储、Three 资源加载及网页表单等 DOM 依赖。小红书包保持原样，未上传。

| 产物 | SHA-256 |
| --- | --- |
| index.html 或 dist/LitterLoot.html | f0cd4c8305988d54969a15be7d033af77177066593bd9bf6291b0e621406666b |
| LitterLoot-web.zip | 5a421fe50d7ea1f7b6fff9edee3edccd1344bf790938c62c45e7f7970fdbd215 |
| Cat-Preview.html | db38000c5e0858d6633f436d0c00f13d3c02d01fa529b46d990f3cd4e2f5bccd |

## 3D 网页 0.2.6 三花与贴图预览

Windows Chrome 150.0.7871.125 使用 SwiftShader 离线渲染。单文件与分文件网页在 395 × 755 触屏模拟视口中分别检查了[刨砂](../release-assets/calico-dig26.png)和[闻砂](../release-assets/calico-sniff26.png)。两个入口加载的三花 PNG 与交付原图逐字节一致。

[预览器](../release-assets/skin-preview26.png) 的默认三花、切回模型原图、多选、拖入、粘贴、再次载入 GLB 和换肤通过基础检查。在刨砂 0.20 秒暂停后换图，侧面镜头和动作时间保持不变。另见[正面图](../release-assets/calico-front26.png)。

规则与体感脚本 24 项通过。shared 预检结果为 REVIEW，提示 WebGL、存储、DOM 和 Three 资源加载，未发现阻断项。未测 Android 真机与硬件加速，未改动小红书试包，未上传。

| 产物 | SHA-256 |
| --- | --- |
| Model/Skins/三花.png | 25f860ea5e9bcfa930d0bf9c3a55b777e0dcb6720659120df82248e6bc408df1 |
| Cat-Preview.html | 8f76be3b5c7d857e798ca22e4a2ad409858c48cb1d7dada3f52cf9f662923d16 |
| index.html 或 dist/LitterLoot.html | c3e49eb15039d26cba2e449580d462d31f593dc88b091b66e3c782279f2dcba9 |
| LitterLoot-web.zip | 38a967aa897a3ce25fb9b02e902bf059564a22a2bbf2db78dee7876a32c33348 |

## 3D 网页 0.2.5 基础检查

2026-12-29，Windows Chrome 150.0.7871.125，离线单文件，395 × 755 触屏视口。6 个来访时间点分别显示 Cat2 的 Dig、Squat、Cover 或 Sniff，检查了[小橘埋砂](../release-assets/cat2-cover.png)、[闻砂](../release-assets/cat2-sniff.png)与[临时三花](../release-assets/cat2-calico.png)。GLB 中有 29 根骨骼和 8 个片段。分文件版、领养缩略图和自定义 PNG 替换未做浏览器实测。

- 重启后在独立目录重建，两个单文件入口与 dist/web 六个文件的 SHA-256 全部匹配。模板和截图 PNG 的 CRC 校验通过。
- node --test tests/rules.test.cjs tests/web-tilt.test.cjs 共 24 项通过。shared 静态预检为 REVIEW，无阻断项，提示 WebGL、存储、DOM 与 Three 资源加载。未在 Android 真机验证，未上传，未改小红书包。

| 产物 | SHA-256 |
| --- | --- |
| Model/Cat2.glb | e720e93a03a4ed55a8461e23998fa35b699cb2fce95b86519a827c3a2af5c2bc |
| index.html 或 dist/LitterLoot.html | f69420213b62f48d6a82e0d7380d5ae75c57a1f0be2144c11f0f49096fdb78df |
| LitterLoot-web.zip | 6ee4919a739e100b3f34745ca7b0c7ee39ee3d6f97d0a3fef8fb8bd41796d456 |
| LitterLoot-xhs.zip | 4932f203cc0fe74a3699883804f9a3f25b2d9cf989725948e1ddfe006b660b67 |

## 3D 网页 0.2.4 基础检查

2026-12-28，Windows Chrome 150.0.7871.125，Pixel 7 触屏模拟。浏览器虚拟陀螺仪依次输入三个物理轴的 1 弧度每秒，rotationRate 的 alpha、beta、gamma 分别读到 57.3 度每秒。与 [W3C 的旋转速率定义](https://www.w3.org/TR/orientation-event/#devicemotioneventrotationrate) 和 [Chromium 的设备运动实现](https://raw.githubusercontent.com/chromium/chromium/main/third_party/blink/renderer/modules/device_orientation/device_motion_event_pump.cc) 一致。

- 用手势按钮下铲和抖砂，等对准桶口后依次绕 X、Z、Y 轴各转动约 0.45 秒，每次间隔静止。旧版 0.2.3 在 Z 轴旋转后已计入 1 团。0.2.4 在 X、Z 轴后保持 0 团，只在 Y 轴侧翻后计入 1 团。两版对比使用 ?lite=1，共用网页体感代码。
- node --test tests/rules.test.cjs tests/web-tilt.test.cjs 共 24 项通过。新增测试经浏览器适配层输入原始事件，覆盖四个屏幕朝向和两侧倾倒。
- 3D 来访取固定时间点，检查普通砂和水晶砂、盆中与边缘的闻砂姿态。[修改前](../release-assets/sniff-before24.png) · [修改后](../release-assets/sniff24.png) · [三花](../release-assets/sniff-calico24.png)
- shared 预检为 REVIEW，沿用 0.2.3 的本机存储、画布、启动提示和 Three.js 加载器检查项。未做 Android 真机测试，未改小红书试包，未上传。

| 产物 | SHA-256 |
| --- | --- |
| index.html 或 dist/LitterLoot.html | e009ba811bc8b3d67584e49bb6f1df549b95c09121f3979c16cfc5278be72e45 |
| LitterLoot-web.zip | 120a9cf9170e1cb285afc1358f1e6a012da6d7a5b990332296c2a9f47fc9a193 |
| LitterLoot-xhs.zip | 4932f203cc0fe74a3699883804f9a3f25b2d9cf989725948e1ddfe006b660b67 |

## 网页 0.2.3 慢网启动验证

2026-12-28，Windows Chrome 150.0.7871.125，Pixel 7 触屏模拟，412 × 839。以下为浏览器模拟和本机网络记录。未连接用户的 Android 真机，未部署 0.2.3。

- [线上原入口](https://function729.github.io/LitterLoot/index.html) 的 HTML 与主脚本通过 curl 获取时均为 200。主脚本与本地 0.2.2 一致，解压后 3,916,069 字节。Chrome 模拟安卓和桌面冷启动都出现停留在「正在铺猫砂…」。一次安卓模拟等待 45 秒未进入。另一次浏览器分段读取 27 秒收到 1,337,744 字节后由测试主动终止。可确认本机浏览器存在传输迟滞，无法确定手机端的具体网络原因。
- 本地 HTTP 逐段发送新版 index.html，在前 137,792 字节后暂停。约 1.30 秒可以点击下铲。这时界面图片和 Three.js 均未到达。筛砂期间发出剩余内容，按钮位置保持到本铲结束。完成入桶结算后存档清理次数为 1，回到砂盆切换为 3D。完整 HTML 为 1,153,747 字节，Node 默认 gzip 估算约 481 KB，首段约 55 KB。
- 独立文件和分文件网页可启动 3D。?lite=1 或拦截场景文件时使用 2D，分文件网页拦截主脚本时显示下载失败及重新加载。规则与体感模拟 23 项通过。shared 静态筛查为 REVIEW，提醒核查浏览器存储、画布、启动提示和 Three.js 内置加载器。未接入外部资源。
- [原站加载画面](../release-assets/online-wait23.png) · [首段已可操作](../release-assets/slow23.png) · [结算后切回 3D](../release-assets/ready23.png)

| 产物 | SHA-256 |
| --- | --- |
| index.html 或 dist/LitterLoot.html | 0d02395a5fb7b7ab751836ea30abcf402d5667abdd623b5367946812f33f3d2b |
| LitterLoot-web.zip | 6587a9b07589dc601c27c3a5df6417b1add9ecdc5e57b618d8be9220d7845fa9 |
| LitterLoot-xhs.zip | 4932f203cc0fe74a3699883804f9a3f25b2d9cf989725948e1ddfe006b660b67 |

## 3D 网页 0.2.2 基础检查

2026-12-28，Windows Chrome 150，断网，396 × 704 视口。U 盘入口完成下铲、筛净、入桶和继续铲砂。卷卷便便结算显示 10.2 厘米、新图鉴、首次记录，图鉴详情显示 1 次和 10.2 厘米。试叫小橘，检查刨坑、蹲姿、埋砂、回头闻和离场。独立 HTML 的相邻三团试验同卡显示三行，合计 14 币。

- [落铲](../release-assets/dive22.png) · [刨坑](../release-assets/digCat22.png) · [蹲姿](../release-assets/cat22.png) · [埋砂](../release-assets/bury22.png) · [回头闻](../release-assets/nose22.png)
- [单团结算](../release-assets/win22.png) · [图鉴详情](../release-assets/entry22.png) · [三团结算](../release-assets/triple22.png)

运行 node --test tests/rules.test.cjs tests/web-tilt.test.cjs，23 项通过。覆盖来访、掉回后尺寸保留、同类纪录与解压隔离。未做手机实测。shared 静态筛查为 REVIEW，提示手动核查 Three.js 加载器、本机存储与画布操作。小红书试包沿用 0.1.0，未上传。

| 产物 | SHA-256 |
| --- | --- |
| LitterLoot.html | 7a0daba5737740e8b11921ce5a96c88ff63d442c351a47de60bdd9de45ed3731 |
| LitterLoot-web.zip | 248f6a5c2073a2fe11c5f978de5611ca2383af21e358a1feb7ab27c86569e8ab |
| LitterLoot-xhs.zip | 4932f203cc0fe74a3699883804f9a3f25b2d9cf989725948e1ddfe006b660b67 |

## 3D 网页 0.2.1 基础检查

2026-12-28，Windows Chrome 150.0.7871.125，断网，396 × 704 视口。U 盘入口核对小橘进盆与跳过。单文件从新档开始，浅铲点按 7 次筛净一铲。连续收集两种得到 6 币，进领养页免费领养三花后金币仍为 6。试叫随机得到三花，来访中途刷新后猫、目标编号、开始时间一致，结束时盆中从 1 团变为 2 团。未在手机上复测体感手感。

规则与体感模拟合计 21 项通过，包括网页四种铲砂组合、领养条件、满盆、解压隔离、重开与来访恢复。shared 静态筛查为 REVIEW，沿用 0.2.0 的 Three.js 加载器、本机存储和画布三项提醒。小工具发行包未重建，未上传。

| 产物 | SHA-256 |
| --- | --- |
| dist/LitterLoot.html | 8969f0615c485a0e23a94c4a212cba0c2a58efcacf046624c9796e899cc16141 |
| dist/LitterLoot-web.zip | 78b7d632053746bc6addadbcb8be28bfbd6810d11a3a2d59c21af922d3acfb64 |
| dist/LitterLoot-xhs.zip | 4932f203cc0fe74a3699883804f9a3f25b2d9cf989725948e1ddfe006b660b67 |

## 3D 网页 0.2.0 基础检查

2026-12-28，Windows 桌面 Chrome 150.0.7871.125 断网。仅做本地基础验证，没有连接真实手机、上传预览或进行平台审核。

- 从 U 盘根入口和 dist/LitterLoot.html 启动，主画布标记 3d。检查 396 × 704 的触摸模拟、390 × 844 和 1280 × 800 横屏布局。禁用 WebGL 后回到 2d。截图见 release-assets/play3d.png、sift3d.png、tip3d.png、book3d.png 和 gear3d.png。
- 新档轻点左上堆，模拟侧倾约 24° 后回正没有误铲。模拟上沿下压约 22° 再回挑，点四次按钮筛砂，发现圆圆尿团时清理仍为零。对桶后停稳、输出侧翻角速度，只入桶一次，金币变 3，余两团。中途有一次截图后紧接侧翻未入桶，增加静止采样再侧翻后通过。未量测实际手机传感器时序和帧率。
- 查看图鉴和详情，核对材质、铲子、盆的模型预览以及解压入口。试验盆用深斗铲筛出两个卷卷便便和一个爱心尿团。规则 15 项、网页体感 3 项通过，包含下铲轴互换、方向示范校准和双向倾倒。未做整套跨端回归。
- shared 静态筛查为 REVIEW，无阻断项。js.network 指向包内 Three.js 通用加载器，场景和界面使用本地资源，断网观察未发现 HTTP 或 HTTPS 请求。js.storage 为本机存档和调校偏好，js.dom 为主画布与安全区。未把这一结果当作任何平台审核结论。

| 产物 | SHA-256 |
| --- | --- |
| dist/LitterLoot.html | 8d7f29404b54db598da3e4fc0ddff4069fa2a01228ab6c5522232d102674420c |
| dist/LitterLoot-web.zip | 68528d1f08d94f585ce025f4bf22f9089e7035f70bcaec8eb2e9ab55c1e95d82 |
| dist/LitterLoot-xhs.zip，0.1.0 未改 | 4932f203cc0fe74a3699883804f9a3f25b2d9cf989725948e1ddfe006b660b67 |

## 网页 0.1.3 基础复测

针对用户报告的压低上沿不响应、左右翻动误铲，合成姿态与角速度标签相反的样本。横向转动不铲，压低并抬回能铲。模拟角速度通道互换、方向反转的设备，示范校准后通过。左右倾倒保护继续通过。Chrome 从 U 盘原入口加载，模拟点右上角一团，保持侧倾完成下铲和入桶，目标计数 1，余下两团。检查主画面已无猫头和爪子。

网页包预检提示人工核对本机存储与主画布，两处均为已有网页功能。小工具 ZIP 未变。真实手机上的下铲轴、个体握姿未实测。3D 草图不构成实机画面证据。

- 网页 HTML SHA-256 为 bafe25477fa299b2be23994da623658905ea82f759c3e5d148f83ce4b599a0a0
- 网页 ZIP SHA-256 为 fcf8578f318cf68a3909460a346e29e2c2da96a66958493e4e5e883bf7606971

## 网页 0.1.2 基础复测

点选后位置固定、左右侧翻及转场防误倒两项模拟检查通过。Chrome 从 U 盘根入口断网加载，在 390 × 844 视口模拟轻点右上方第二团、转腕、压腕回挑、点按筛砂、对准后侧翻。入桶计数为 1，剩余第 1 和第 3 团。真实手机手感待反馈。网页预检的两项复核仍为网页本机存储和主画布。小工具 ZIP 摘要未变。

- 网页 HTML SHA-256 为 a7dd87b06513c82e5cd4ff5e8f95d3bc79e9b2f4eb5d72602c988c879da8a860
- 网页 ZIP SHA-256 为 b913312c92edd4708ce43b3fda903f208d3b4d87973c8db2e647da93633a3a75

## 网页 0.1.1 基础复测

2026-12-27。复现旧版收到约 4° 小幅转腕并回正即下铲。新版本用 node --test tests/web-tilt.test.cjs 检查倾斜方向、回正、忽略平移和下压回挑，两项通过。日常 Windows 账号下用 Chrome 离线加载根入口，模拟绕 Y 轴向右转动时预览点向右，小幅压腕不触发，完整压腕回挑触发。尚未在真机复测。

网页 ZIP 预检的两项人工复核对应网页本机存储和主画布，调校设置在无法存储时仍可用于本次游玩。小工具发行文件沿用 0.1.0。

- 网页 HTML SHA-256 为 6542f2ca520efe02955bee5d51aac4e077420c13501df427f7b41e5fddb08eba
- 网页 ZIP SHA-256 为 3360a9631719b8db22642cf17ad7ff5d5e6015d278a210f2be93ec4aa1bf1600

## 原型 0.1.0

2026-12-27 · 0.1.0 · Windows，Node 24.14.1，Chrome 150.0.7871.125。仅保留本轮已有结果。手机实测和 3D 性能均未验证。

| 范围 | 已观察到的结果 |
| --- | --- |
| 规则与模拟输入 | Node 15 项通过。含容量、空铲、提前发现、滑落、两团同类结算、离线 5 团、喂食下限、换砂、解压隔离和临时读档。合成角速度与加速度能走完一铲 |
| 网页 | 断网文件入口、独立 HTML、网页目录、解压入口及本机 HTTP 均能启动。1280×800、390×844 和 320×568 画面可见。鼠标拖动、模拟触屏点按、暂停后继续、拒绝授权后改手势、重新打开查看进度均已走通 |
| 小红书本地模拟器 | redapp 1.0.7 启动官方 SDK 0.2.0，iPhone 布局。等待体感超时后点按下铲、筛砂、倒入，待清理从 3 到 2，余额从 0 到 3，图鉴收集 1 次。模拟器没有真实运动数据 |
| 小红书 API 模拟 | 按 60 ms 间隔注入角速度完成一铲，重复失焦恢复只有一个订阅。旧版本或读取失败不会改写浏览器存储 |
| 包检查 | 小工具 ZIP 的 PlayableHub 预检无静态发现，目录和 ZIP 审计均为 3 文件、0 警告。redminitool 0.2.2 的 dev 与 dry-run 返回 CAPABILITY_DISABLED，已用 redapp 1.0.7 完成本地模拟和 dry_run。未确认任何上传 |
| 仍未实测 | 手机网页的真实位移、压腕、轻重抖与侧翻手感，创服后台模拟器，Android 和 iOS 相同试包扫码，真机持久化和弱机帧率 |

网页 ZIP 的 shared 预检为 REVIEW。人工核对两处为网页端 localStorage 和获取主画布 DOM。前者仅存在于网页适配器，后者用于绘制和接收输入。小工具包没有网页本地存储降级。

本轮修正了底栏图标压字、三团初始绘制重叠、目标排序与控制样本不匹配、以及仅前送时落点被锁住的问题。样本见 [三团同铲](../release-assets/triple.png) 和 [小红书模拟器入桶后](../release-assets/mini-book.png)。

项目内 node --test tests/rules.test.cjs 可运行基础规则检查。tests/browser.cjs 和 tests/preview.cjs 为本轮留档的可选脚本，使用独立 Playwright 和 Chrome 环境，环境变量 PW_MODULE、CHROME、SHOTS 分别指定模块、浏览器和截图目录。游戏本身不依赖这些工具。

## 产物 SHA-256

| 文件 | 摘要 |
| --- | --- |
| LitterLoot.html | eddb7da43b800bf986a9483afe8f4c461ffe04ab6ca9436c1643741411830bce |
| LitterLoot-web.zip | f3c607fbfc42e90f2b387ec893e1671edb221d6f55b619e50fdbadf92a33447d |
| LitterLoot-xhs.zip | 4932f203cc0fe74a3699883804f9a3f25b2d9cf989725948e1ddfe006b660b67 |
