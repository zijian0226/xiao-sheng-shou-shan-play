# 素材出处与颗粒度

逻辑画布是 **480×270**（16:9）。整张画布用最近邻放大，不在运行时做非整数缩放，避免颗粒混在一起。

角色高度都按这个画布量：

| 角色 | 画布上的帧高 | 处理 |
| --- | --- | --- |
| 普通小兵 | 16px | Pixemith 16×16 表原尺寸使用 |
| 史莱姆 / 孢子 | 16px | Tiny Tileset 原图是 32×32，最近邻缩小到一半，动画框坐标同步除以 2 |
| 精英骷髅 | 24px | Foozle 48×48 横条最近邻缩小到一半。小兵用 16px，这档只给精英 |
| 妖将 | 32px | Pixemith 32×32 食人魔，原尺寸 |
| 猴兵、天兵 | 24px | 自制，深色描边，身子大约 18–22px |
| 小圣 | 原帧尺寸，不缩放 | 定稿四套动作，见下方。脚底锚点对齐，不重采样 |
| 守关妖王 | 48px | 自制，大约 44px 高，落在 40–56 的范围内 |

## 现成下载

| 文件 | 用途 | 页面 | 授权 |
| --- | --- | --- | --- |
| `assets/sprites/px/skeleton.png` `zombie.png` `goblin.png` `bat.png` `slime16` 源 `imp.png` `cultist.png` | 右侧小兵，16×16，6 列：待机 / 移动 / 攻击 / 受伤 / 死亡 | [Pixemith Free Pixel Monster Pack](https://arslaneren-dev.itch.io/free-pixel-monster-pack) | CC0。见 `assets/licenses/pixemith-monsters-license.txt` |
| `assets/sprites/px/ogre.png` | 妖将 | 同上 | CC0 |
| `assets/sprites/px/slime.png` `sporeling.png` 及同名 json | 16px 史莱姆、孢子妖 | [Tiny Tileset — Top-Down Monsters LITE](https://tinytileset.itch.io/top-down-monsters-free) 的 32px 表做了整数缩小 | 可免费用于游戏，不要单独当素材包或 NFT 再卖。见 `assets/licenses/tinytileset-monsters-readme.md` |
| `assets/sprites/elite-skel/` `elite-bow/` | 24px 精英骷髅兵、骷髅弓手 | [Foozle Skeleton Grunt](https://foozlecc.itch.io/lucifer-skeleton-grunt-enemy)、[Hunter](https://foozlecc.itch.io/lucifer-skeleton-hunter-enemy) | CC0。原 48px 条带仍留在 `assets/sprites/grunt` 和 `hunter` |
| `assets/maps/battlefield.png` | 当前战场背景。选定的 32 色像素地图，480×270，原尺寸绘制，不缩放、不重新量化 | 用户选定稿 | 项目内使用 |
| `assets/icons/skills/` | 32 张神通图标，24×24。树上和详情里按原始像素 1:1 绘制，不缩放、不重新调色 | 用户选定稿 | 项目内使用 |
| `assets/tiles/town.png` | 早期程序铺地用过，当前战场不再绘制 | [Free RPG Town & World Tileset](https://arslaneren-dev.itch.io/free-rpg-town-world-tileset-16x16) | CC0 |
| `assets/props/pine_tree.png` 等 | 早期边缘装饰，当前战场不再叠加 | 同上 | CC0 |
| `assets/props/prop_peach_tree.png` `prop_bamboo_cluster.png` | 早期边缘点缀，当前战场不再叠加 | [Guofeng Tea House](https://ann96619.itch.io/guofeng-tea-house-courtyard-free-32x32-pixel-art-starter-pack) | 可免费用于游戏，不要把原图单独再发行。见 `assets/licenses/guofeng-license.txt` |
| `assets/ui/` | 选关和神通页的像素框感；战斗 HUD 主要是画布上的色块 | [Pixemith Free Pixel UI Pack](https://arslaneren-dev.itch.io/free-pixel-ui-pack) | CC0 |
| `assets/ui/start-bg.mp4` `start-bg.jpg` | 开始界面背景。视频 1344×768、24fps、246 帧，正放加倒放约 10.21 秒无缝循环，无音轨；JPG 是首帧占位 | 用户选定稿 | 项目内使用 |
| `assets/vfx/sword-slash.png` `fire-0*.png` | 已下载备用。战斗里的棒气、箭尾、虚线圈是按 480 网格画的亮色像素，避免把 64px 特效硬缩出混颗粒 | [像素挥砍](https://opengameart.org/content/pixel-art-sword-slash-effect)、[Weapon Slash](https://opengameart.org/content/weapon-slash-effect) | CC0 |
| `assets/audio/` | 命中、射击、界面 | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds)、[RPG Audio](https://kenney.nl/assets/rpg-audio) | CC0 |
| `assets/fonts/fusion-pixel-8-zh_hans.woff2` `fusion-pixel-8-latin.woff2` | 8px 界面和战斗 HUD。简体中文与拉丁数字分开子集 | [融合像素字体 Fusion Pixel](https://github.com/TakWolf/fusion-pixel-font) 2026.11.10，比例体 | SIL Open Font License 1.1。可随游戏分发，不要把字体单独拿去卖。全文见 `assets/fonts/OFL.txt` |
| `assets/fonts/fusion-pixel-12-zh_hans.woff2` `fusion-pixel-12-latin.woff2` | 12px 标题、关卡名、失败结算的仙缘行、神通名 | 同上 | 同上 |

## 自制，可直接换 PNG

| 文件 | 规格 |
| --- | --- |
| `assets/sprites/hero/hero.png` | 定稿 1x 母图，39×35，14 色。游戏里播放的是下面的逐帧，不是把这张图放大 |
| `assets/sprites/hero/idle/` | 待机 13 帧，46×37，锚点 [21.5, 35]，每帧时长见 `motion.json`，循环 |
| `assets/sprites/hero/attack/` | 远程普攻 18 帧，54×55，锚点 [20.5, 53]，共 800ms。`hit` 在 355ms 发射棍气 |
| `assets/sprites/hero/cast/` | 施法 18 帧，42×52，锚点 [19.5, 50]，共 1400ms。已解锁神通共用 |
| `assets/sprites/hero/death/` | 倒地 16 帧，45×37，锚点 [18.5, 35]，共 1780ms，停在末帧 |
| `assets/sprites/custom/xiaosheng.png` | 早期占位，战斗已改用上面的定稿帧 |
| `assets/sprites/custom/monkey24.png` | 24×24，上排待机、下排攻击，各 4 帧 |
| `assets/sprites/custom/archer24.png` | 24×24，同样两排 |
| `assets/sprites/custom/boss48.png` | 48×48，上排待机、下排攻击，各 4 帧。关卡用色调区分妖王 |

换图时保持透明背景和这个格子，不用改代码。
