# 火锅屁王 · 第三阶段交接

**0.3.2，2026 年 12 月 26 日。** 工程目录为 `U:\Project\Multi\PlayableHub\HotpotWhoFarted`。双击根目录 `index.html` 或独立文件 `dist/standalone/Hotpot.html`。玩家坐 03 桌，无尽和限时用 04 一名电脑食客，大逃杀用 04、05 两名电脑食客。主动放屁每安全释放 1 点得 1 分，自动放屁不计分。玩家出局后立即结算。

## 0.3.2 竖屏与离线入口

| 维护方向 | 接手要点 |
| --- | --- |
| 页面入口 | 根目录 `index.html` 直接使用 `dist/web/game.js`，找不到时显示修复提示。Vite 开发服务器用 `vite.config.js` 切到 `src/entry/main.ts`。`scripts/entry.mjs` 与 `scripts/pack.mjs` 共同生成外置脚本页和离线单文件。改入口后要跑 `tests/entry.mjs`，覆盖三种文件和两种 HTTP 入口。 |
| 屏幕与镜头 | `src/view/layout.ts` 按画布宽高、安全区和可用高度计算菜单牌、餐厅、操作区、小票的布局。短屏优先保留两排菜盘，长屏抬高视点并展示食材说明。相机参数和所有点击范围由同一次布局给出。 |
| 绘制与触控 | `scene.ts` 按新视口裁切相机，`conveyor.ts` 用当前视角投影。触点先转成画布逻辑坐标，再反算到菜单或餐厅。竖屏顶部、操作台由 `portrait.ts` 绘制。`hud.ts` 复用警告、表情提示、按钮和小票。 |
| 切屏与复测 | `src/entry/main.ts` 在缩放时松开手动长按，游戏中切换横竖屏会暂停。暂停后仍保留自动放气的剩余时间。运行 `tests/portrait.mjs` 检查触摸、旋转、暂停和安全区，运行 `tests/browser.mjs` 检查原有电脑操作。 |

[竖屏菜单](portrait-menu.png) · [大逃杀查桌](portrait-watch.png) · [模拟安全区](portrait-safe.png) · [结算](portrait-caught.png)。项目之外的复盘见 PlayableHub 手册 `docs/08-hotpot-lessons.md`。

## 0.3.1 主菜单

- `src/view/menu.ts` 管理三行菜单的绘制、键盘选中项和点击坐标。直接点一行就入座。音量键独立，空白处点击不转发给传送带。主菜单、游戏和小票都画在同一主画布内。
- `src/entry/main.ts` 在菜单和对局之间切换。主菜单只调用 Game.animateRoom 推动场景。选择模式后新建 Game，进入 ready。暂停页返回会结束本局，重玩保留模式。第四阶段记录时须排除菜单、未开吃和主动放弃。
- `src/view/scene.ts` 用独立镜头近看主角，进游戏后还原对局镜头。主菜单与对局共用模型。小人表情和夹菜动作在 actors.ts，餐厅招牌在 restaurant.ts，圆角路径在 shapes.ts。
- `tests/browser.mjs` 与 `tests/modes.mjs` 复查菜单点击、键盘选项、切换模式、静音、暂停返回、结算返回、缩放和旧版画布兼容。参考[主菜单](menu.png)和[待机表情](menu-puff.png)。

### 平台入口评估

当前交付范围为独立网页，已做电脑浏览器和触摸模拟测试。菜单不新增网页路由、网络请求、平台 SDK 或专用依赖。下面是移植安排，未上传任何平台。

| 平台 | 入口安排 | 验证依据 |
| --- | --- | --- |
| B 站 Toy | 同一网页内选模式，保持 ZIP 根入口、相对路径和鼠标操作。移动端须检查触控、横竖屏和宿主遮挡。 | [官方内容自检](https://github.com/bilibili/toy/blob/main/skills/toy/references/content-checklist.md) |
| 抖音小站移动端 | 推荐流用单击进入，横屏推荐流保留平台主按钮。详情页内显示完整选局和长按玩法。按安全区重新排版，核实单画布环境、Ready、前后台和转码。 | [官方指南](https://creator.douyin.com/doubridge/portal/guide)与[开发规范 1.3.0](https://lf-douyin-game-fe.douyinstatic.com/obj/venus/douyin_interact_bridge_cli/release/skill/releases/1.3.0/douyin-interact-bridge-skill.tar.gz)中的 references/container.md |
| 小红书小工具 | 预览展示实机和玩法，入口由宿主管理。进入后可单击选局。依实际视口和安全区布置模式按钮，验证 WebGL、长按和返回。 | [全屏体验](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/fullscreen-experience.md)与[图形边界](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/webgl-boundaries.md) |

## 0.3.0 三种模式

| 维护方向 | 代码 | 接手要点 |
| --- | --- | --- |
| 模式、时间和分数 | `src/core/match.ts` | limits 管理 60 秒限时、20 秒淘汰间隔、5 秒加赛。以本局游戏时间计算截止时刻，每桌只在开轮时记录累计整数分，用十分之一分为单位比较本轮七成加累计三成。加赛只比同分者新增分数。 |
| 逐桌模拟 | `src/core/game.ts`、`seat.ts`、`neighbors.ts` | 玩家输入只控制 03。rivals 管理电脑，match.rivals 指定启用哪些桌位。active、报告、气味、查桌、离场时钟均按桌判断。无尽和限时补位，大逃杀不补位。首轮和决胜轮自然胀气速度分别为通常的三倍和四倍。 |
| 同步和结算 | `src/core/match.ts`、`game.ts` | 每个固定步先处理每桌的释放和失败，再判胜负及截止。限时结束同帧的个人失败优先。大逃杀同帧全灭平局，剩一人获胜。有多人继续时比较混合分。倒数结束遇平分，进入加赛，仍并列末位则一同出局，所有在场者打平则平局。跨轮长按、气量和风险都保留。 |
| 显示和输入 | `src/view/hud.ts`、`scene.ts`、`src/entry/main.ts` | 主菜单点击选模式或按 1、2、3。顶部显示计时和各桌混合分，红底为末位。暂停冻结模拟，重玩保留模式。本次打开期间各模式最高分分开记录。 |
| 后排 05 桌 | `src/view/restaurant.ts`、`aisle.ts`、`actors.ts`、`particles.ts` | 仅在大逃杀启用 05，替换原座位和人物的显示。座椅、胸牌、粒子和视线与桌号对应。胜利时 exitAge 和 receiptWait 先完成进行中的驱离，有待离场者再依次送出。演出不改变规则时间。 |
| 自动验收 | `tests/match.test.mjs`、`tests/modes.mjs` | 前者跑固定步规则，后者由 browser.mjs 调用，使用真实鼠标和键盘事件测试限时结算、大逃杀决胜、加赛与胜利。 |

**第四阶段入口。** 维持纯规则层与平台存储隔离。区分主动放弃、有效结算和胜利演出结束，按对局编号只记一次。为三种模式分别保留前十名，覆盖损坏存档、拒绝写入及临时记分。当前没有浏览器存储读写，页面刷新会清空最高分。

## 0.2.3 自然涨气、满气倒数和表情

| 维护方向 | 代码 | 接手要点 |
| --- | --- | --- |
| 气量与计分 | `src/core/seat.ts`、`neighbors.ts` | gasRules 管理容量、开局前上限、涨气间隔、满气宽限和自动时长。两桌闲置每秒加 1 点。满 100 点倒数 3 秒，实际放出一点才重置倒数。自动释放持续 1 秒，计入气味、查桌、失控和动作，不增加分数。自动状态下电脑不做决策。 |
| 开局和暂停 | `src/core/game.ts`、`src/entry/main.ts` | 等待时最多攒 10 点，允许不吃饭直接按住开局。waiting 与 resumePhase 区分开局和暂停，不再从上次夹菜推断。暂停或失焦会取消手动输入，保留倒数和自动放屁剩余时间，同时停音。 |
| 气泡 | `src/view/bubble.ts`、`hud.ts` | 气量以气泡尺寸和数字显示，满气振幅随 3、2、1 逐级增大。位置相对按钮留出间距，按钮热区不动。自动出局的小票依据 caughtOnAuto 给出原因。 |
| 表情与更名 | `src/view/actors.ts`、`restaurant.ts`、`hud.ts`、`index.html` | 眉眼沿用原造型。独立的 lip 组用四段折线表现抿嘴，随角色时钟颤动。页面标题、无障碍说明、店招与小票均改为《火锅屁王》。沿用工程路径与单文件入口。 |
| 验收 | `tests/pressure.test.mjs`、`tests/browser.mjs` | 重点复测不吃开局、吃满或自然涨满、倒数期间放气、自动放屁时被抓、暂停恢复和重开。浏览器记录见 TESTS.md。 |

## 0.2.2 补位与特效

| 维护方向 | 代码 | 接手要点 |
| --- | --- | --- |
| 补位时机 | `src/core/game.ts` | 继续使用 5 秒空座期。驱离结束 1 秒后，arrival 进入 4 秒的进场动画。guestIndex 先指向下一身衣服。直到坐稳才新建 Neighbor，途中没有得分、吃菜与被查判定。 |
| 路径和衣服 | `src/view/seats.ts`、`aisle.ts`、`restaurant.ts` | entrance 输出走路、转弯、侧移与落座的姿势。椅旁预留了转身空间。食客的髋膝和手臂跟随身体运动。shirtColor 按入店次序循环六色，衣身与衣袖共享专属材质。离场时保留本人衣色。 |
| 粒子 | `src/view/particles.ts`、`scene.ts` | 每桌复用 10 个气泡、19 块棕色碎粒和 10 道星芒。借助真实遮挡让粒子待在各自座位附近。短按有反馈，松手后不再生成，失控才触发一次爆点。新一局或新人入座时重置粒子。 |
| 结算演出 | `src/entry/main.ts`、`hud.ts` | 失控即时结算并锁定分数，endTime 仅驱动特效。receiptDelay 为 0.62 秒，burstLife 为 0.88 秒。被抓仍直接出小票，邻桌出局不打断玩家。 |
| 复测 | `tests/presentation.test.mjs`、`tests/browser.mjs` | 验证连续换客、暂停、座椅转向、粒子消散和重置。浏览器实测保留在 TESTS.md。 |

## 0.2.1 回转餐台与视角

- `src/view/camera.ts` 管理世界透视镜头。前后桌、过道、椅背和墙面共享这一镜头。screen 和 hallScreen 将物体投到操作坐标上。前排实物盘、空盘及过客台词都用同一投影。调整构图后复测取菜区、按钮与两条传送带。
- `src/view/conveyor.ts` 中的 backTrack 由两段直道与两个半圆组成。后排 17 只盘子共用四套几何体，随场景时钟运行，不向输入层注册热区。前景各盘保持同一物理尺寸，远近变化由透视产生。
- `src/view/seats.ts` 保存座位坐标。餐台、椅子和个人锅由 `restaurant.ts` 布置。五名食客均朝柜台，04 桌的牌子挂在椅背上，空座时仍然保留。`actors.ts` 的 glance 依座位错开左右转头时机，眼睛先动、头和肩膀依次跟随。气味加重时加快转头并延长停留。
- `src/view/aisle.ts` 的 neighborSeat 让 04 桌沿用同一套张望动作。夹菜时回正，受查时向过道侧看，离场时从座椅转身。过客和服务员继续独立走动。本次没有更改核心计分、怀疑、出局或补位时序。

## 0.2.0 交付与分工

| 维护方向 | 代码 | 接手要点 |
| --- | --- | --- |
| 头型与表情 | `src/view/portraits.ts`、`actors.ts` | 重做下颌三层截面。主角头宽缩至之前的 85%，服务员约 87%，其余角色 87%。发型、眼镜、帽檐和表情部件随骨架一起缩放。 |
| 食客规则 | `src/core/seat.ts` | Seat.eat 和 advance 处理进食、过量惩罚、放气、风险、得分及出局。Game 沿用 Seat 接口，tables[3] 是玩家，tables[4] 是当前邻桌。按固定步长推进。 |
| 邻桌和过客 | `src/core/neighbors.ts` | Neighbor.decide 只接收时间步长与本桌是否已收到转头预警。第一位食客贪心，下一位较谨慎。后桌单独供餐，使用同一份菜单。Visitor 只可报告气味或短暂引开服务员。 |
| 巡逻与结算 | `src/core/game.ts`、`atmosphere.ts` | floor 负责巡查、过客和离场时序。服务员停步时锁定 target，整次检查不会换桌。air 按桌维护，roomAir 汇总实际释放量，仅供背景反应。 |
| 过道动作 | `src/view/aisle.ts` | neighborSeat 复用同一位 04 号人物演出进食、出局、起身和被架走。两名店员的手随食客身体移动。crossing 驱动捂鼻、举手、指认、低头。 |
| 可读性 | `src/view/hud.ts`、`actors.ts` | 查 03 桌用红色提醒，查 04 桌用青色提醒。玩家一直能看气量和风险跳字。服务员按目标桌的怀疑变脸，店员离场期间不另设隐形巡查。 |
| 验收 | `tests/aisle.test.mjs`、`tests/browser.mjs` | 覆盖双桌同放、目标锁定、过客反应、风险、离场、补位、两分钟模拟及静音页面操作。实测与包标识见 TESTS.md。 |

### 调参和下一阶段注意事项

- 第一轮在开吃后约 2.45 秒预警，查 03 桌。此后比较各桌剩余气味与累计怀疑，优先追查过客报告。连续查一桌两次后，另一桌气味高于 0.16 时优先去看。怀疑越高，下一轮巡逻越短。投诉只加快行走，停步 0.34 秒、转头 0.28 秒、盯桌 0.8 秒保持不变。
- 过客暂按怕尴尬、投诉、追查、自我怀疑的顺序轮换，便于复测。追查者停留时需遇到一次新释放才报告，连续按住只算一次。自我怀疑者分散 1.75 秒注意力。
- 04 桌出局即冻结分数。待本轮注视结束、过道空出后，驱离持续约 3.35 秒。空座 5 秒内完成换客，旧气味仍会在店内逐渐消退，新人不继承旧人的个人怀疑。暂停冻结所有人。做大逃杀时需要关闭补位。
- 固定演示路线为红薯开局，先不放。约 10.37 秒查 04 桌，约 11 秒抓到邻桌。换成主动长按，红薯仍会在第一轮被抓，牛肉仍会先失控。实际对局以服务员动作和提示为准。
- 第三阶段已将参赛桌位和补位策略改为按模式配置。保留现有规则测试，尤其是“只抓目标桌”、“松手仍有残留”和“驱离中可以操作”。

## 0.1.2 人物造型

- 造型交给 `src/view/portraits.ts`。Look 区分主角、服务员和背景顾客。portrait 负责脸部轮廓、头发、帽子和眼镜。jersey、sleeve 和 apron 负责服装，forearm 生成前臂。只用程序几何，不增加贴图和模型依赖。
- 动作和表情仍由 `src/view/actors.ts` 驱动。换头型时让眼睛和眉毛留在面部前方，避免将活动零件放进静态合批组。保留头顶问号、感叹号以及帽檐下看向玩家的视线。
- 店内人群布局和衣色在 `src/view/restaurant.ts`。左桌灰发圆镜食客、中桌短发与发髻食客、右桌方镜和红棕短发食客仍复用原来各自的气味反应。
- 复核重点为待机、夹菜、挤眼、吃撑、服务员侧脸与盯桌。未改变规则、时序或镜头。前一版压缩包继续留在项目目录中。

## 0.1.1 反馈迭代

| 问题 | 已接入 | 调试位置 |
| --- | --- | --- |
| 吃太快 | 两次固体食物间隔小于 3 秒，风险增加 0.2，4 秒内累积速度乘 1.45，可与辣味叠加。吃菜本身不出局。满气时拒绝固体，饮料可取。 | seat.ts 的 meal、eat、advance 和 game.ts 的 take |
| 回头难读 | 正常横走时侧脸。0.34 秒刹步抬头，0.28 秒加速回头，目光锁定 0.8 秒。只在最后一段抓现行。 | game.ts 的 check 和 turnTime，actors.ts 的 turnAngle 和 createWaiter |
| 空盘 | 额外两只空盘一直循环，原有食材取走后也留空盘。弯道经过时用空盘遮住后方食物点击区。 | conveyor.ts 的 emptySlots、maskEmpty 和 hud.ts 的 dishAt |
| 主角表情 | 长按时挤眼，吃撑、逼近失控和出局时变脸。0.2.3 增加了满气反应和颤动的嘴角。 | game.ts 的 face，actors.ts 的 emote |
| 店内反应 | 按释放量加味并随时间散去。顾客按不同阈值张望、捂鼻、扇风。服务员检查期间闻到味道会皱眉或眯眼，之后怀疑会减弱。 | core/atmosphere.ts 和 actors.ts 的 react、diner |

## 工作边界和接手顺序

| 阶段 | 负责方向 | 交接条件 |
| --- | --- | --- |
| 1 · 已完成 | 玩法和 3D 表现 | 单桌、三种食材、可见的传送带回转、气量和风险分开、巡逻、两种结局、静音、暂停。构建和桌面回归见 TESTS.md。 |
| 2 · 已完成 | 规则、角色动画 | 一名电脑食客、逐桌追查、四类过客、双人驱离和试验补位。 |
| 3 · 已完成 | 模式与平衡 | 无尽补位、60 秒限时和固定三桌大逃杀。验证自动胀气、混合计分、跨轮长按、同刻淘汰和加赛。 |
| 4 · 待做 | 浏览器存储与结算 | 用唯一对局编号只写一次，分模式记录前十。坏档保留原值，禁写时临时记分。当前 best 只在内存里。 |
| 5 · 待做 | 美术、性能、交付 | 增加表演变化、最终造型与音效。多桌压测、完整可用性测试和新包复核。手机真机、平台 SDK、联机、上传均另行安排。 |

## 模块和接口

| 维护方向 | 入口 | 修改位置与约束 |
| --- | --- | --- |
| 玩法 | `src/core/game.ts` | Game 接收 take(id)、press、release、pause、resume。tick 以 1/60 秒为单位推进，不访问浏览器。seat.ts 中的 menu 控制食材。servings、belt、stopAt 分别控制盘序、带速与巡逻。 |
| 输入与生命周期 | `src/entry/main.ts` | 负责坐标换算、固定步进、捕获释放、失焦暂停、重开和本次最高分。窗口缩放、指针取消和失去捕获都清空按住状态。 |
| 渲染调度 | `src/view/scene.ts`、`camera.ts` 与 `mesh.ts` | 一个可见 WebGL 画布。横屏设计坐标 1600 × 900，竖屏宽 800、高度按比例计算。HUD 离屏纹理限高 2048，渲染长边上限 1920 像素。静态网格合并，动画关节单独保留。 |
| 转盘和点击 | `src/view/conveyor.ts` 与 `hud.ts` | track 按距离求去程、半圆和回程。每帧把盘子投影为椭圆，按最后一次绘制的盘号取菜。按钮只抖画面，命中范围固定。调整半径后重测弯道与按钮间距。 |
| 角色与场景 | `src/view/actors.ts` 与 `restaurant.ts` | 关节控制夹菜、转头、走路、憋气和警告。检查时刻只读规则层的 turn、looking。横屏保留 C 版镜头，竖屏随尺寸调整俯角，驱离经过时不改变操作坐标。 |
| 声音 | `src/platform/web/sound.ts` | 首次交互启用 Web Audio。按一次性事件和 holding 合成简短音效。静音或音频不可用时规则照常推进。 |
| 构建和验证 | `vite.config.js`、`scripts/pack.mjs`、`tests/` | IIFE 经典脚本加相对路径。打包脚本附 Three.js 许可，并另行生成单文件试玩版。构建后测生产包。 |

**气量和风险。** 气量在 0 到 100 间，横屏右下、竖屏左下的绿色气泡内显示数值，满气时气泡抖动。每秒消耗 10 点。失控风险单独累积，只用红色按钮抖动和跳字表示。红薯起步连续放约 4 秒失控，辣味倍率 1.52，普通恢复从极限到零约 6 秒。所有数值待试玩后平衡。

**一次动作的路径。** 点击盘子后，由 view.dish 找到上一帧的盘号，交给 Game.take 检查、扣盘和更新气量。场景依据 sinceMeal 播放夹菜，音效消费 eat 事件。停止操作只终止按住，不能清除已积累的风险。

## 发布包和来源

Three.js 0.160.1 为唯一运行依赖，使用 MIT 许可，版权说明保留在两个产物内。场景、人物、菜品和 HUD 由本工程程序生成。音效为本地振荡器合成，无外部音乐。文字使用系统字体。设计图只用作参考，游戏运行不需要图片下载。截图来自本次自动化试玩。

构建后如需新 ZIP，在工程根执行以下命令，给新版本使用独立文件名。仅压缩 dist/web 下的两个文件。单文件版用于本地双击，包含内联脚本，不作平台上传包。

```powershell
Compress-Archive -LiteralPath 'dist/web/index.html','dist/web/game.js' -DestinationPath 'dist/Hotpot-web-next.zip'
Get-FileHash -LiteralPath 'dist/Hotpot-web-next.zip' -Algorithm SHA256
python ../tools/preflight.py dist/Hotpot-web-next.zip --target shared --json
```
