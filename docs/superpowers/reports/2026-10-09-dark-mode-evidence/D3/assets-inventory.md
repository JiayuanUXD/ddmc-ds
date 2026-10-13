# 组件里用图片资源画的图标与底图：夜间表现清单（交 D4）

> 2026-10-13 补注（组件暗黑模式整体评审 Minor 6）：文中标「未经 API 核对」的节点号，已提交的证据里没有它们的 API 读数，没有登记进已核对节点清单 `tools/structure/test/fixtures/figma-verified-nodes.json`；引用它们的说法以标注原文与截图为准。

D3 的 Icon 一项只管 `<Icon>` 组件（207 个图标走 `currentColor`，换完仍写死颜色的只有 `like-filled`、`Dislike-filled`，见 README §5）。
组件里还有不少直接 `<img src=…>` 的切图，颜色画在图片里，CSS 变量改不了；它们在暗黑模式下的样子属于 D4「组件逐个核对」（计划 D4 的
「不经设计变量、靠白色/浅色背景假设才成立的写法逐个修」与重点组件「底部导航」）。这里按 2026-10-09 的代码扫描列全，标出颜色与能找到的夜间稿，
D3 不改。扫描方法：列出 packages/ui、biz、blocks 源码里 import 的 .svg/.png/.jpg（不含示例），SVG 读 fill/stroke/stop-color，位图统计不透明像素的主色。

## A. 深色单色图形：夜间落在深色底上会看不见（要处理）

| 组件 | 切图 | 颜色 | 夜间稿 |
|---|---|---|---|
| ui `TabBar`（底部导航） | `home-default`、`home-sel-icon`、`cate-default`、`cate-sel-icon`、`eat-default`、`eat-sel-union`、`cart-default`、`cart-sel-body`、`mine-default`、`mine-sel-union`（10 个 SVG，约 52 KB） | `#1A1A1A`（`var(--fill-0 / --stroke-0, #1A1A1A)`，另有 mask 用的 white） | 有：分类页夜间帧底部导航 2102:33436——未选中图标的线条与填充 `#F9F9F9`（绑定变量），选中的绿色渐变块不变、线条 `#F9F9F9`；文字 `#999999`，选中 `#00B740` |
| ui `TabBar` | `rank-default`、`rank-selected`（榜单，骨架没用） | `#333333` | 没找到 |
| biz `ModuleTitle`（今日疯抢标题字） | `frenzy-char-feng/jin/qiang/ri` | `#1A1A1A` | 首页夜间帧 1119:29568 的今日疯抢模块没改（还是白天配色） |
| blocks `ProfileHeader` | `icon-settings`、`icon-bell` | `#1A1A1A` | 「我的」页只有浅色稿 |
| blocks `ProfileHeader` | `icon-account` | `#808080` | 同上 |
| blocks `ProfileHeader` | `member-years-badge`（会员年限底） | `#E8E8E8`、`#C6C5C5` 等灰色 | 同上 |
| blocks `OrderRiderPanel` | `contact-chat.png`、`contact-phone.png` | `#101010` | 没找到 |
| blocks `CheckoutAddressDelivery`、`CheckoutPriceDetail` | `arrow-right.png` | `#808080` | 没找到 |
| biz `ProductCard` | `tag-expand.svg` | `#AAAAAA` | 没找到 |
| blocks `SoulRecipe` | `difficulty.svg` | `#1A1A1A` + white | 没找到 |
| blocks `ProductSummary` | `spec-avatar-icon.svg` | `#E6E6E6`（浅灰，夜间在深底上很亮） | 没找到 |

底部导航有夜间稿，按裁定 5「有夜间设计的换」应该换，但它是图片切图：复制一份夜间版 SVG（约 52 KB）超过导出首页剩下的 25 KB 预算。
不增加字节的做法：保留原切图当 CSS `mask-image`，用 `background-color` 取 `color.icon.primary`（浅色 `#1A1A1A` 与切图相同，夜间 `#F9F9F9` 与夜间稿相同）；
`LayeredImage` 的写法要改，浅色截图基准（ui tab-bar、blocks 一级页骨架 4 张）要逐像素核对。D3 没做，交 D4。

## B. 浅色底块：夜间会是亮块

| 组件 | 切图 | 说明 |
|---|---|---|
| blocks `CheckoutAddressDelivery` | `tab-connector.png` | `#F0F0F0` 的白色连接块（两个 tab 之间的过渡），夜间卡片底变深后会露出白块 |
| blocks `AdSlot` | `placeholder.png` | 默认图是整块白底卡片 + 浅灰「叮咚买菜」字标（`#F0F0F0` 为主），夜间是一块白卡 |
| blocks `ProductSummary` | `sincerity-card.png` | 「真诚卡」切图，`#F0F0F0` 底；商详夜间稿的说明文字（3737:6444）里写「真诚卡…效果不 ok」 |
| blocks `ProfileHeader` | `subcard-delivery.png`（「免配送费」子卡底图） | 浅色底图；D3 按「背景图」叠了 60% 黑 |

## C. 彩色徽标、插画、内容图片：按规则「彩色不变」与「商品图片蒙层 0%」保留

绿卡相关（`green-card-badge`、`greencard-logo`、`green-card-logo.png`、`tag-green-card-leaf`、`badge.svg`）、AI 入口（`ai-circle`、`ai.svg`，以及叠在彩色圆上的白色
`ai-glyph`、`ai-spark`、`ai-text`）、疯抢火焰 `frenzy-flame`、福利图标 `welfare-*`、溯源盾牌 `shield-*`、营销标签（`tag-frenzy-price`、`tag-low-price-icon`、`rank-top`、
`rank-arrow`）、心智腰封 `mind-belt` 的底与 logo（商详夜间稿 2835:7906（未经 API 核对） 的通栏绿色渐变不变）、成分徽章、会员徽章底、评价星 `star`、勾选 `check`、播放 `play`、气泡
`speech-bubble`、优惠券展开箭头 `expand-arrow`，以及商品图、骑手头像、鱼塘图标、加购商品、免运费角标、翻牌按钮、小贴士标签、安心配送角标等内容图片。
