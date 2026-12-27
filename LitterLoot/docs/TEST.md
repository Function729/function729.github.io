# 今天铲到啥 · 2D 玩法验证记录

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
