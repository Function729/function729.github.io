# 交接 · 网页 0.2.11 / 小工具 0.1.1

## 等待 Cat2 后进入网页

- src/entry/web-boot.js 等待 Three 和 Cat2，解析完骨架和贴图后才创建 3D 场景。开局有访客时还会等该猫的毛色。其他毛色仍按需解码。单文件和六文件入口均支持。
- 1.8 秒和 8 秒的计时仅控制提示。模型失败或 WebGL 不可用时保留选择。点击「用 2D 打开」或主动访问 `?lite=1` 才进 2D，本次不会自行切回。WebGL 暂时中断会暂停并等待恢复。
- scripts/build.cjs 已去掉 src/scene/cat.js。游戏来访、领养卡和暂停预览共用 Cat2。旧几何猫源码保留供查阅。小工具 0.1.1 的发行包未变。见[本地检查](TEST.md)。

## 网页 0.2.10 / 小工具 0.1.1

## 网页震动和首屏

- 试震使用两段 160、180 毫秒的脉冲，间隔 110 毫秒。游戏中铲尖触砂 52 毫秒、筛砂 24 毫秒、掉落 76 毫秒，入桶 60 和 80 毫秒。按实际时长保护筛砂加速度检测。单独的震动权限弹窗不属于网页 Vibration API。调用结果只说明浏览器是否接收请求。
- 单文件网页保留首段游戏逻辑，随后传输界面与 Three，再传输 Cat2、小橘和三花，最后传输其余 12 款毛色。分文件部署仍为六个文件。游戏启动与毛色解码不再用旧几何猫占位，领养预览会短暂显示「加载中」。只有资源失败或长时间未响应才使用旧模型。
- 普通开局先显示 3D 砂盆。已有访客时等对应毛色，准备阶段从核心脚本运行起最多等约 8 秒。网络较慢时可手动进 2D，自动兼容后不会在操作中途切画面。设置底部从本次页面导航开始计时，猫模型一项不包括其他毛色的按需解码。
- 本次仅更新网页，未上传。小工具试包仍为 0.1.1。见[检查记录](TEST.md)。

## 网页 0.2.9 / 小工具 0.1.1

## 14 款毛色更新

创作者提供了 14 张无腮红 PNG。模型默认场景、绘制模板和试衣间的「恢复原图」使用同一份小橘.png。旧静态 Ginger 场景未改动。网页的简化猫也去掉了额外绘制的腮红。领养顺序、昵称与存档格式保持不变，小工具沿用已有的 0.1.1 发行包。

下次替换底图时先运行 `node scripts/sync-cat-base.cjs` 同步模型。其余毛色的压缩和构建步骤见[换肤说明](../Model/Skins/README.md)。工程归档只收录本次使用的网页贴图缓存。

## 网页 0.2.8 / 小工具 0.1.1

## 震动和新增毛色

- src/platform/feedback.js 只响应接触、筛砂、甩落和结算事件。网页通过 navigator.vibrate 发送不同长度的短震或双震。小工具按 9500 版本门槛和方法存在性调用 xhs.miniTool.vibrateShort。清空网页震动、异步报错和无接口都不会阻塞游戏。
- 筛砂反馈至少间隔 185 毫秒，震动后短暂屏蔽筛砂的线加速度分量，保留角速度。设置的 haptics 写在日常存档，旧档默认开。快速试震独立于开关。
- 网页追加 12 个贴图槽位，小橘和三花编号不变，三花仍保存在 owned[3]。新增领养状态存入 adopted，昵称仍由 catNames 管理。日常只随机抽取已领养的猫。使用空盆试验可以检查全部猫咪。解压模式只显示已领养的猫。
- 猫咪试衣间保留 PNG 原图。网页只在用到对应猫咪时解码毛色，共享两套骨架，最多缓存四张外部贴图。网页 2D 兼容画面和小工具仍使用简化猫咪。重建参阅[贴图说明](../Model/Skins/README.md)。以下为历史版本。

## 网页 0.2.7 昵称与倾倒

- [贴图清单](../Model/Skins/cats.json) 按原来的两只猫排列。scripts/cat-pack.cjs 根据文件名推导默认名，构建时同时提供给玩法和预览器。小橘沿用 GLB 原图。新昵称按猫咪编号保存在可选字段 catNames，不改旧版存档键、领养状态和模型索引。
- src/entry/cat-name.js 使用网页表单，在装备面板暂停时输入。按保存才写入，恢复默认时记为空字符串。输入不会触发游戏快捷键。试验盆与日常隔离。
- src/scene/pour.js 测量四种模型的中心、半径和宽度。stage.js 随倾角反向平移并转开握柄，按铲沿高度和本铲最大半径补偿偏移。物品越过铲沿后绕自身中心转动，按时间采样下落，保留原来的结算时点。2D 兼容画面同步向桶内偏移。没有调整体感轴向或触发阈值。
- 以下是历史版本。

## 网页 0.2.6 三花与换肤预览

- Model/Skins/三花.png 为创作者原图。3D 来访和领养共用贴图。程序花纹仅在缺图或解码失败时备用。小橘、存档和领养条件不变。
- [猫咪试衣间](../release-assets/Cat-Review-20261228/Cat-Preview.html) 使用相同的 Cat2、GLTFLoader 和底色图。启动时展示三花，切换时仅替换基础颜色贴图，采用 sRGB 和 flipY=false。仅在浏览器内预览，临时文件不会写入项目。
- 源码在 src/preview。scripts/build.cjs 调用 scripts/build-preview.cjs 生成离线预览器。src/vendor/three-orbit-0.160.1.min.js 封装 Three.js r160 的 OrbitControls，使用相同许可，仅供预览器使用。网页 ZIP 仍为六个文件。
- 发布游戏时使用根目录 index.html 或 dist/LitterLoot-web.zip。小工具包保持原版本。下面是历史版本。

## 网页 0.2.5 自制猫咪

- Model/Cat2.glb 原样保留。scripts/cat-pack.cjs 读取默认的 Skin UV 场景，排除重复静态场景，在内存重排 GLB 数据。仅支持当前内嵌底色贴图和骨骼结构。若增加材质通道、压缩或形态键，先更新打包器。src/vendor/three-cat-0.160.1.min.js 由 Three 0.160.1 的 GLTFLoader 和 SkeletonUtils.clone 打包，共用原 Three 实例和许可。
- 网页分文件发行需同时带上 index.html、game.css、start.js、game.js、scene.js 和 cat-model.js。单文件 index.html 已内嵌全部数据。游戏优先启动，模型稍后载入，缺失时显示旧猫。2D 和小红书包维持原样。
- src/scene/visitor.js 按 13.8 秒的来访时钟取样。src/scene/stage.js 负责走位，渲染预览时单独复制骨架。可查看画布的 data-cat-model 和 data-cat-clip。存档、领养、每次来访的落点和奖励不变。
- [换肤说明](../Model/Skins/README.md) 说明替换小橘和三花的路径。三花目前为绑定位姿上的临时花纹。新增猫种时同步调整猫种登记、领养条件、随机选择、存档与贴图清单。旧版说明见下。

## 网页 0.2.4 倾倒轴与闻砂

- src/platform/web.js 将 DeviceMotionEvent.rotationRate 中的 alpha、beta 按屏幕方向转成单独的 tipX、tipY。src/core/web-motion.js 的 bucket 只积累 tipY，保留转场保护、静稳时间和 12°、18°、36° 三档。调校页没有姿态数据时用同一侧翻通道。原下铲学习通道、抖砂输入及旧存档编号都保留，后续若统一轴定义要一起考虑迁移和体感复测。参见 [W3C 旋转速率定义](https://www.w3.org/TR/orientation-event/#devicemotioneventrotationrate)。
- src/scene/stage.js 让猫绕到砂堆侧面，在靠近后沿时沿盆壁站立。src/scene/cat.js 的头部位置补偿了身体俯仰和呼吸，用两下轻点代替整颗头下沉。2D 兼容画面同步缩短了低头距离。
- [猫咪模型交接清单](CAT-MODEL.md) 是下一阶段的建议。本版没有外部猫模型，也未加入 GLB 加载器。以下内容为版本历史。

## 网页 0.2.3 GitHub Pages 慢网启动

- 脚本构建后，根目录 index.html 和 dist/LitterLoot.html 为相同的单文件网页。只需替换静态站点发布目录中的 index.html。本轮只在本机修改和测试，没有向 GitHub 写入。
- scripts/build.cjs 先输出启动提示和可交互代码，再输出界面图片和 Three.js。src/view/hud.jpg 为 A.png 的同分辨率 JPEG 发行副本，采用 mozjpeg 质量 84。保留原 PNG。
- src/entry/start.js 提供 8 秒等待提示、资源错误与重试。src/entry/web-boot.js 在玩法脚本收到后给完整场景预留 1.1 秒。若资源仍在下载，简化画面先开放触控，等瞄准阶段没有面板、手指、换砂或压腕动作再切换。读档和体感只启动一次。?lite=1 跳过 3D 初始化。
- dist/web 和网页 ZIP 支持分文件发布，保留 index.html、game.css、start.js、game.js、scene.js 五个文件。小工具仍用原版独立包。以下是历史版本说明。

## 网页 0.2.2 来访动作和入桶结算

- src/core/web-match.js 中的 visitPose 统一管理 13.8 秒来访。src/scene/stage.js 控制走位和镜头，cat.js 控制前爪、后腿、头和尾巴，litter.js 根据同一落点与刨埋进度控制砂面凹陷。返回时撞见来访从第 5.4 秒开始。保留跳过与预留一团的规则。
- stage.js 将落铲俯角调至约 60°，用铲尖位置补偿握柄位移。点击、上划与压腕的时长和传感器阈值沿用上一版。
- WebMatch.prepareHand 为每团首次赋值 mm，范围 20～120 毫米。筛净时标记 firstSeen。WebMatch.deposit 只计算实际入桶的物品，按种类取同一铲中的最大值，与入桶前的纪录比较。旧档没有 best 时从首次入桶开始记录，保留已有收集次数。解压不写纪录。
- src/view/win.js 渲染单团和多团结算。src/entry/app.js 收到入桶事件后暂停操作，关闭卡片后转回砂盆。图鉴详情由 src/view/sheet.js 绘制。源码归档在 archives/LitterLoot-0.2.2-source.zip。以下是历史版本说明。

## 网页 0.2.1 铲砂节奏与猫咪领养

- src/core/web-match.js 的 WebMatch 负责网页筛砂系数、领养和来访。旧档 owned[3] 作为三花领养状态，猫咪栏不再提供装备切换。发现两种收集物后可主动领养。试验盆使用临时副本。
- 按钮触发 1.04 秒下铲。上划和压腕保持半秒。stage.js 与 2D 兼容画面根据 digProgress 过渡，铲尖触砂时才扬起颗粒。
- 新来访复用已有计时器。空闲时到点显示来访，重新进入且有最近未展示的砂团时按 35% 概率从蹲姿开始。正在铲砂时不打断。visit 保存猫、目标编号和起始时间，presented 避免同一团重复演出。来访期间已在盆内预留一团，隐藏到埋砂结束。测试召唤在盆满时不加团。
- src/scene/cat.js 用本地模型实现两只猫、眨眼、蹲姿、摆尾和刨砂。测试入口位于 src/view/honey.js 的 canCall 分支，正式发布前评估是否移至试验盆。0.2.0 完整基线保存在 archives/LitterLoot-0.2.0-source.zip。

## 已选 A，网页已切换为实时 3D

- 继续从 U 盘 LitterLoot/index.html 进入可以沿用原路径的网页存档。单独复制 dist/LitterLoot.html 也能玩。小红书包、网页日常存档结构和上版调校偏好均保留。
- src/scene/geometry.js 生成五槽铲、握柄、落点环与四种收集物。studio.js 负责光照、木地板、编织垫、绿植、砂盆和可见桶口。主场景上方没有猫，猫咪花色仍可在装备和暂停页查看。
- src/scene/litter.js 用实例化模型实现两种砂、五个可复用砂堆、铲内浮砂和落粒。静态砂层和砂堆按规则数据生成，只计算散落颗粒的简化弹跳。体感动作由原规则判定，粒子没有独立结算权。
- src/scene/stage.js 映射 Match 的动作阶段、投射点击射线、处理回挑和倾倒、缓存图鉴与装备缩略图。场景离屏渲染后合成到主画布。遇到不支持 WebGL 的浏览器会回到 2D 玩法。
- src/view/honey.js 使用 release-assets/concepts/A.png 中的界面区域绘制状态栏、提示、动作按钮和底栏。数字和按钮随状态更新，3D 场景独立生成。新档三堆在左上、中间和左下，旧档保持原有位置。新档初始金币遵循原规则从 0 开始。
- 只更新网页请运行 node scripts/build.cjs web，再运行 python scripts/pack.py --web-only。Three.js 0.160.1 的经典脚本和 MIT 许可从 src/vendor 一起打进网页，不需要 CDN。release-assets/play3d.png 等为本次浏览器实拍，concepts 中保留设计原图。
- 下一步在目标手机上确认压低上沿、回挑、抖砂和轻翻的实际手感与帧率。尚未连接小工具 3D 版、互动发奖或任何外部发布。0.1.3 的 2D 基线可从 archives/LitterLoot-0.1.3-source.zip 恢复。

以下记录保留 2D 版本的设计背景。

## 网页端 0.1.3 调整

移除日常砂盆后面的猫头和搭在盆沿的前爪，保留来访与外观存档。调整画面中心，避免上方空白过大。网页版动作识别优先使用手机上沿相对起始握姿的俯仰变化，不再以单个角速度通道达到峰值作为下铲前提。姿态不可用时回退至重力方向或积分角速度。设置可通过真人示范一次压低再抬起来学习下铲轴及方向，独立于倾倒、抖砂与点按选点。

3D 方向预览见 release-assets/concepts 的 A、B、C 三张图。它们是界面草案，未作为运行时背景。后续界面仍需保留解压入口和体感开关。

## 网页端 0.1.2 调整

倾斜定位与压腕动作冲突，网页端改为点击砂面选点。src/entry/input.js 在体感开启时固定按下位置，允许重新点选。src/core/web-motion.js 只处理压腕回挑、抖砂和倾倒，不能移动准星。保留下铲 16° 的默认值，侧翻默认由约 36° 改为 18°，可在 12°、18°、36° 间切换。镜头移动期间只判断是否停稳，到桶口后才累计侧翻角度。src/view/web-controls.js 显示动作幅度。调校参数与日常存档分开保存。

仅构建网页时使用 node scripts/build.cjs web 和 python scripts/pack.py --web-only。小红书发行目录及 ZIP 保留上一个版本。3D 接入时继续从网页 host.makeMotion 创建输入实例。

## 2D 玩法基线

2026-12-27 的 0.1.x 版本用于验证铲砂操作、节奏和结算。

## 现有边界

| 模块 | 职责 | 转 3D 时怎么办 |
| --- | --- | --- |
| src/core/game.js | 单盆、归一化落点、容量、筛砂、逐团发现和入桶、来访与解锁 | 保留 Match。用砂面局部坐标映射 x、y，保持每团 id 不变 |
| src/core/motion.js | 角速度、可选加速度转换为移动、下铲、抖砂、侧翻 | 保留 Motion.frame 和输入量纲，按真机体验调阈值 |
| src/platform/web.js 与 xhs.js | 各自负责权限、设备数据、存档与安全区 | 继续隔离网页与宿主，3D 场景不读平台 API |
| src/core/storage.js | 存档校验、异步写入合并、失败退避和恢复 | 保留版本 1 存档，避免把网格和粒子写入存档 |
| src/entry/app.js 与 input.js | 固定时间步、输入切换、暂停、触控坐标、事件反馈 | 将 locate 改为屏幕射线求砂面交点，保留弹窗与取消手势的行为 |
| src/view | 当前斜俯视画面、砂铲、猫、桶、粒子、图鉴与装备界面 | 画面层可替换，当前 picture、showScoop、drawBed 和 bin 是参考 |

当前规则顺序为 aim → dig → sift → reveal → pan → tip → pour → back。若铲空或所有物品掉回，reveal 直接返回 aim。用手腕压低时 motion.arm 预示下探，确认回挑进入 dig。dust 表示剩余散砂，hand 中各自的 open、slot 和 a.id 控制露出与位置，wobble 和 roll 表示摆动与滑落，turn 和 tilt 表示镜头进度与铲面侧翻。

**3D 首先重做一铲。** 先放一个砂盆、一把铲、一个目标和一个桶。让铲尖沿砂面下探，铲柄围绕握持点回挑，砂粒从铲孔落下，镜头自动对桶，侧翻时目标沿铲面滚入。保留现有动作输入和结算时刻。粒子碰撞只驱动画面，发现、掉回和发币仍由规则层决定。现有单画布构建在 paint.js 获取 2D 上下文，替换为 WebGL 时需一并调整初始化、界面合成和尺寸换算。

## 留档

- 双击 dist/LitterLoot.html 重现第一铲。「设置 → 试验盆 → 相邻三团」重现三团同铲，退出试验回日常。
- 双端独立包在 dist，版本恢复包在 archives。release-assets 中的图片为玩法截图，未制作正式发布封面。
- 0.1.x 阶段保留了 2D 基线，没有进行账号登录、上传、预览码生成或提审。
