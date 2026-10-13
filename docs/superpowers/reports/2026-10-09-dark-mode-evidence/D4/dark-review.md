# 组件暗黑模式 D4：逐个组件的暗色截图核对

> 2026-10-13 补注（组件暗黑模式整体评审 Minor 6）：文中标「未经 API 核对」的节点号，已提交的证据里没有它们的 API 读数，没有登记进已核对节点清单 `tools/structure/test/fixtures/figma-verified-nodes.json`；引用它们的说法以标注原文与截图为准。

- 范围：ui、biz、blocks 与骨架的每个示例在 `data-theme="dark"` 下的截图基准，共 **286 张**（与浅色基准一一对应，名字在浅色名后加 `-dark`，与浅色基准放在同一个
  `__screenshots__/<测试文件>/` 目录里）。浅色 286 张一张没变（见 README §7）。
- 看法：每张暗色截图都与它的浅色截图并排看过（联系表 `screenshots/`，第一轮整套看、修完再整套生成后看有变化的），找「浅色残留块」「看不清的字或图标」「白底假设」；
  重点组件再对照 Figma「暗黑模式」文件 `J8ggVhfJYKHceGctw21hOo` 的夜间帧，用计算样式断言钉住（`packages/*/test/browser/dark-review.test.tsx`，用例名写节点）。
- 取舍顺序沿用 D2：对照表与对照表写明的规则 → 对照表外的看夜间稿 → 推不出（照实标 `unresolved`，进治理项 `tokens.darkDerived`）。
- 「与夜间稿」一栏：**一致**＝与夜间稿或对照表的规则相符；**第一轮不一致，已修**＝第一轮暗色截图看到问题、D4 改了组件或设计变量；**有偏差，待确认**＝有夜间稿或走查标注与现在不同，
  按裁定没改、交设计负责人；**按对照表与规则（没有夜间稿）**＝这个组件没有夜间稿。
- 第一轮与修后的对比：`screenshots/round1-vs-fixed-sheet-01..03.jpg`（左第一轮、右修后，只列有变化的），checkbox 与标签、品控溯源标题字是第二轮看到的，
  见 `screenshots/round2-vs-round3-sheet-01.jpg`。第一轮到最终有变化的暗色截图 57 张（其中 toast-basic 是 ≤3 级的生成抖动）；评审修复轮又重录了 11 张（`screenshots/review-fix-sheet.jpg`，浅色 | 修前暗色 | 修后暗色）。

## 第一轮看到的问题与处理（汇总）

| 问题 | 涉及 | 根因 | 处理 |
|---|---|---|---|
| 不带颜色类的图标、文字在暗黑模式下是深色字，看不见 | Icon basic/sizes、Pressable 只有图标的示例、购物车页头的定位图标与箭头、分类页头部的搜索图标 | `:root body` 的文字色按 `:root` 的主题解析；主题写在页面根节点（设备容器、示例外层）上时 body 不跟着变，继承来的颜色停在浅色模式 | ui `styles.css` 在 base 层加 `[data-theme] { color: var(--color-text-primary) }`：写了主题的元素重新取正文文字色，就近的 data-theme 说了算；浅色截图都不写 data-theme，像素不变 |
| 颜色画在图片里的单色切图夜间看不见 | 底部导航线条、今日疯抢标题字、「我的」页设置/通知/账号图标、骑手联系图标、提单页右箭头、灵魂菜谱难度图标；商详规格占位图标是亮的浅灰 | 切图颜色在图片里，CSS 变量改不了 | ui 新增 `TintedImg`、`LayerImg` 的 `tint`：浅色照旧画原切图（只多一个 `display:none` 的兄弟节点），暗黑模式隐藏原切图、显示同尺寸的单色图层（背景色取设计变量，切图当遮罩），开关与 `ddmc-dark-only` 同一套主题选择器；切图地址只引用一次，不增加字节 |
| 白色切图块 | 提单页收货地址页签中间的连接切图 | 同上（白色画在图片里） | 同上，单色图层取卡片底（夜间稿 6105:5797 `#1F1F1F`） |
| 商品图被压没 | 叮咚特色、首页特色的磁贴商品图 | `mix-blend-mode: darken` 把白底融进浅色卡片，夜间卡片变深后整张图被压暗 | 混合模式开关 `--ddmc-dark-blend`：夜间取 `normal`（商品图不压暗，色板对比「商品图片蒙层」夜间 0%），浅色回到 `darken` |
| 示例的白底、深底假设 | 叮咚特色示例衬底写死 `#F5F5F5`；首页头部示例借主要文字色当深色衬底 | 示例代码 | 衬底分别改成页面底、固定深色（原始色 `#1A1A1A`） |
| 浅色块 | 绿卡单选未选中的浅金底、「我的」页子卡底部浅绿光晕、品控溯源卡片（白色 40% 提亮层） | D2 推不出、暂保留浅色取值 | 先取对照表或色板对比最接近一行的夜间值（`#8A650F` 40%、`#1F723C` 80%、全透明），照实标推不出 |
| 字母键黑字落在变深的键底上（1.27:1） | 键盘 | 字母键底用语义颜色卡片底，夜间跟着变深 | 新组件值 `keyboard.key-bg`，整套键盘夜间保持浅色（夜间稿 895:38585 只有浅色系统键盘） |
| 会员券面额棕字 2.45:1 | 优惠券卡片会员券、优惠券列表 | 面额文字与按钮文字共用一个变量 | 拆成 `member-accent`（`#FFF4CB`，4755:14956）与 `member-use-text`（`#77553A`，4755:14981） |
| 底部导航底与夜间稿不同 | TabBar | 底用页面底类，夜间是 `#0C0C0C`；夜间稿 2102:33437 是卡片底 `#1F1F1F` | 新组件值 `tab-bar.bg` |

第二轮（修完整套重新生成之后）又看到：

| 问题 | 处理 |
|---|---|
| 勾选按钮未选中描边 `#515151`、不可选 `#0C0C0C`/`#2D2D2D`，与对照表所在页的 checkbox 规则不同（核对 checkbox 时发现，是 D2 取错） | 按配色说明 7256:27926、7256:28098、7256:28007 改为 `#999999`、`#2D2D2D`/`#5C5C5C`（夜间实例 7256:27830、7256:28062、7256:27949 同值） |
| 灰色标签底跟着页面底变成 `#0C0C0C`，几乎看不出底 | 按规则「标签-填充色替换为6号色」（7256:27809，夜间筛选标签 7256:27740 同值）取 `#2D2D2D`，新组件值 `tag.bg-neutral-subtle` |
| 品控溯源卡片底改深之后，近黑深绿的标题字 1.02:1 看不清 | 标题渐变取品牌绿、黑色叠加层全透明（5.31:1），照实标推不出 |

## 逐个组件

### ui

| 组件 | 暗色截图（张数，目录） | 与夜间稿 | 偏差与处理 |
|---|---|---|---|
| Badge 徽标 | 8 张：badge-bordered-dark、badge-count-large-dark、badge-count-overflow-dark、badge-count-small-dark、badge-dot-large-dark、badge-dot-small-dark、badge-text-large-dark、badge-text-small-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 红底白字彩色不变；带描边的白描边与订单页夜间稿走查标注「角标：填充色为FF3133 描边色为FFFFFF」（5834:21157（未经 API 核对））一致。 |
| Button 按钮 | 11 张：button-default-dark、button-disabled-dark、button-icon-only-dark、button-primary-large-dark、button-primary-medium-dark、button-primary-small-dark、button-primary-xlarge-dark、button-primary-xlarge-fullwidth-dark、button-secondary-large-dark、button-secondary-medium-dark、button-with-icons-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 主按钮绿色渐变、次按钮绿描边绿字夜间不变（规则「按钮填充色不变」，购物车夜间帧去结算按钮 505:29216 同理）；禁用底 #1F723C（对照表 #B3E9C6 → #1F723C）。dark-review 测试 2 条。 |
| CartButton 加购按钮 | 7 张：cart-button-badge-overflow-dark、cart-button-default-dark、cart-button-default-medium-dark、cart-button-default-small-dark、cart-button-disabled-dark、cart-button-out-of-stock-dark、cart-button-with-badge-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 有偏差，待确认 | 加购绿底不变（夜间商卡 7256:27768）。禁用态的浅灰圆 #CCCCCC 是 D2 按用途保持原值（darkSpecOverride #CCCCCC → #515151，治理项已列）；缺货态灰描边图标在 #1F1F1F 上偏暗但看得见。 |
| Cell 单元格 | 6 张：cell-avatar-dark、cell-button-dark、cell-default-dark、cell-select-button-dark、cell-switch-dark、cell-with-trailing-info-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 卡片底 #1F1F1F、分割线 #2D2D2D（规则）、主次文字 #F9F9F9/#999999。夜间稿「通用设置」2315:25779 的系统设置列表是 #2D2D2D 底，属于系统设置页样式，不对应。 |
| FrenzyPriceTag 疯抢价标签 | 4 张：frenzy-price-tag-long-dark、frenzy-price-tag-medium-dark、frenzy-price-tag-overview-dark、frenzy-price-tag-short-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 彩色夜间不变。 |
| HomeIndicator 横条 | 4 张：home-indicator-dark-dark、home-indicator-dark-on-dark-bg-dark、home-indicator-light-dark、home-indicator-light-on-light-bg-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 有偏差，待确认 | 不传 mode 时跟随主题取白条 #FFFFFF（对照表），夜间稿 2102:33438 是 #F9F9F9（D3 已记反向证据）。显式 mode="light" 的两个示例原来衬底用 bg-page，夜间黑横条落在 #0C0C0C 上看不见；评审修复轮把衬底写 data-theme="light"（示例表示浅色页面），夜间仍是浅色页面上的黑横条（D4 评审 Minor 4）。 |
| Icon 图标 | 4 张：icon-basic-dark、icon-colors-dark、icon-sizes-dark、icon-unknown-fallback-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 第一轮不一致，已修 | 第一轮 basic、sizes 看不见：不传颜色类时继承 body 的文字色，主题写在里层元素上时 body 不跟着变。修：写了 data-theme 的元素重新取正文文字色（ui styles.css，base 层）。 |
| Input 输入框 | 5 张：input-controlled-dark、input-disabled-dark、input-search-dark、input-text-dark、input-with-value-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 有偏差，待确认 | 文字类输入框底跟着页面底 #0C0C0C（对照表 #F5F5F5 → #0C0C0C）；选择收货地址夜间稿的走查标注 6887:86373 写「输入框底色替换为6号色（即 2D2D2D）」，标注不在对照表页的规则里，按裁定先取对照表，标注写进 tokens.darkDerived 等设计负责人定。搜索框底 #1F1F1F。 |
| Keyboard 键盘 | 3 张：keyboard-lower-dark、keyboard-symbol-dark、keyboard-upper-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 第一轮不一致，已修 | 第一轮字母键底跟着卡片底变深、黑字 1.27:1。修：新组件值 keyboard.key-bg，夜间整套键盘保持浅色（夜间稿 895:38585 是浅色系统键盘），字母键白底黑字 21:1；要不要出深色键盘仍待确认。 |
| LocationBar 定位栏 | 3 张：location-bar-default-dark、location-bar-interactive-dark、location-bar-long-address-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 绿底白字、彩色图标不变。 |
| NavBar 标题栏 | 6 张：nav-bar-close-with-right-text-dark、nav-bar-immersive-dark、nav-bar-large-title-dark、nav-bar-no-left-action-dark、nav-bar-service-dark、nav-bar-standard-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 标准标题栏底 #1F1F1F、标题与图标 #F9F9F9，与我的优惠券夜间帧 Top Navigation 4755:14943 一致；沉浸式（绿底白字）不变。dark-review 测试 1 条（3 个断言）。 |
| NoticeBar 通知栏 | 7 张：notice-bar-general-dark、notice-bar-general-icon-dark、notice-bar-green-card-dark、notice-bar-important-dark、notice-bar-no-callbacks-dark、notice-bar-white-button-dark、notice-bar-white-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 有偏差，待确认 | 深色通知条本身是深色（D2 推不出、暂保留）；白底类变 #1F1F1F、重要提示变棕底。订单页走查标注「此类提示条的底色为5号色（即515151）」（5834:21153）与现在不同，写进治理项。 |
| Notification 通知条 | 6 张：notification-closable-dark、notification-default-dark、notification-general-tag-dark、notification-important-icon-dark、notification-important-tag-dark、notification-no-callback-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 绿色浅底 → 深绿、红色浅底 → #352020（对照表）；「温馨提示」灰标签底 #2D2D2D（标签填充规则，D2）。 |
| Pressable 可点区域 | 4 张：pressable-default-dark、pressable-disabled-dark、pressable-icon-only-dark、pressable-with-text-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 第一轮不一致，已修 | 第一轮只放图标的示例看不见（继承 body 文字色）。随主题根节点的文字色修好。 |
| PriceTextTag 价格文字标签 | 5 张：price-text-tag-overview-dark、price-text-tag-pink-price-dark、price-text-tag-pink-price-with-original-dark、price-text-tag-pink-text-dark、price-text-tag-red-text-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 红、粉彩色不变，划线价 #999999。 |
| ProductImageTag 商品图标签 | 7 张：product-image-tag-gray-dark、product-image-tag-green-dark、product-image-tag-orange-dark、product-image-tag-overview-dark、product-image-tag-pink-dark、product-image-tag-red-dark、product-image-tag-yellow-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 压在商品图上的角标（商品图不压暗），夜间不变。 |
| QuantityControl 数量加减 | 3 张：quantity-control-default-dark、quantity-control-max-reached-dark、quantity-control-min-reached-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 有偏差，待确认 | 加号绿底不变；到上限的加号浅灰 #CCCCCC 是 D2 按用途保持原值（darkSpecOverride），治理项已列。购物车夜间帧 505:29010 的加减器是方框描边 #515151 的另一种样式，不对应。 |
| SegmentedFilter 筛选栏 | 4 张：segmented-filter-ascending-dark、segmented-filter-default-dark、segmented-filter-descending-dark、segmented-filter-selected-sortable-default-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 选中品牌绿、未选中 #F9F9F9/#999999。 |
| SelectButton 单选/勾选按钮 | 7 张：select-button-disabled-dark、select-button-green-card-dark、select-button-group-disabled-dark、select-button-selected-dark、select-button-unselected-dark、select-button-with-subtitle-dark、select-button-with-tag-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 第一轮不一致，已修 | 核对 checkbox 时发现 D2 取错：配色说明「checkbox-描边色替换为3号色#999999」「填充色反色」（7256:27926、7256:28098）、不可选「填充色替换为6号色、描边色替换为4号色」（7256:28007），夜间实例 7256:27830、7256:28062、7256:27949 同值。改为未选中描边 #999999、填充 #1F1F1F，不可选 #2D2D2D/#5C5C5C。绿卡类型未选中的浅金底第一轮是浅色块，先取色板对比 yellow-opacity02 一行 #8A650F 40%（推不出）。dark-review 测试 4 条。 |
| Squircle 超椭圆 | 5 张：squircle-basic-dark、squircle-full-dark、squircle-radius-steps-dark、squircle-smoothing-dark、squircle-with-content-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 示例色块：彩色不变，浅绿块走对照表绿色浅底。with-content 的占位块原来夜间与页面底同色消失，评审修复轮把它放在卡片上（真实场景），浅色白卡像素不变，夜间卡片底 #1F1F1F 上的 #0C0C0C 占位块看得见（Minor 4）。 |
| StatusBar 状态栏 | 4 张：status-bar-dark-dark、status-bar-dark-on-light-bg-dark、status-bar-light-dark、status-bar-light-on-dark-bg-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 深色字的状态栏夜间变 #F9F9F9（夜间稿 2315:25787），白字状态栏两种模式都是白色（D3）。 |
| Stepper 步进器 | 8 张：stepper-default-dark、stepper-disabled-dark、stepper-max-reached-dark、stepper-min-reached-dark、stepper-small-default-dark、stepper-small-disabled-dark、stepper-small-max-reached-dark、stepper-small-min-reached-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 描边 #2D2D2D（分割线规则）、数字 #F9F9F9。 |
| Switch 开关 | 8 张：switch-disabled-off-dark、switch-disabled-on-dark、switch-medium-off-dark、switch-medium-on-dark、switch-off-dark、switch-on-dark、switch-small-off-dark、switch-small-on-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 开为品牌绿、关为 #515151（D2 对照表），与夜间稿 2315:25794 Toggle 品牌绿一致。 |
| TabBar 底部导航 | 6 张：tab-bar-default-dark、tab-bar-no-home-indicator-dark、tab-bar-selected-mine-dark、tab-bar-six-tab-dark、tab-bar-with-ai-slot-dark、tab-bar-with-badge-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 第一轮不一致，已修 | 第一轮图片切图图标看不见（D3 已知）。修：线条切图换成颜色取 color.icon.primary 的单色图层（夜间 #F9F9F9，2102:33436），渐变块不变；底色新组件值 tab-bar.bg 夜间取卡片底 #1F1F1F（2102:33437）。评审修复轮：「榜单」未选中切图是纯单色 #333333，同样着色（I1），并加断言：6-tab 示例夜间每个未选中图标都是单色图层、与底色对比不低于 3:1；选中态把线条与金色渐变画在同一张图里，保持原样（治理项已列）。dark-review 测试 4 条。 |
| Tabs 选项卡 | 4 张：tabs-four-column-dark、tabs-three-column-dark、tabs-two-column-dark、tabs-vertical-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 选中品牌绿下划线；竖排左栏未选中 #0C0C0C、选中 #1F1F1F（分类页夜间稿 514:43114，D2）。 |
| Tag 标签 | 10 张：tag-basic-dark、tag-basic-green-dark、tag-custom-gradient-dark、tag-custom-tone-dark、tag-dashed-neutral-dark、tag-outline-blue-dark、tag-pill-dark、tag-sizes-dark、tag-solid-red-dark、tag-variants-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 第一轮不一致，已修 | 彩色标签走对照表（绿 #16301F、红 #352020、蓝 #1A2B36），与夜间商卡 7256:27743 一致；灰色标签第一轮跟着页面底变成 #0C0C0C，按规则「标签-填充色替换为6号色」（7256:27809，夜间筛选标签 7256:27740 同值）改为 #2D2D2D（新组件值 tag.bg-neutral-subtle）。dark-review 测试 2 条。 |
| TextArea 多行输入 | 4 张：text-area-controlled-dark、text-area-default-dark、text-area-disabled-dark、text-area-with-count-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 底跟着页面底 #0C0C0C（对照表），字 #F9F9F9、占位 #999999；与 Input 同一问（走查标注 6887:86373 写 #2D2D2D）。 |
| TitleTag 标题标签 | 10 张：title-tag-all-types-dark、title-tag-dingdong-pick-dark、title-tag-frenzy-dark、title-tag-large-dark、title-tag-mei-qi-lin-dark、title-tag-mom-select-dark、title-tag-new-dark、title-tag-presale-dark、title-tag-trend-dark、title-tag-with-title-dark（`packages/ui/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 彩色标签夜间不变。 |
| InfiniteScroll 加载更多 | 2 张：infinite-scroll-loading-dark、infinite-scroll-no-more-dark（`packages/ui/test/browser/__screenshots__/infinite-scroll.test.tsx/`） | 一致 | 辅助文字 #999999。 |
| Dialog 弹窗 | 6 张：dialog-confirm-dark、dialog-feedback-dark、dialog-input-dark、dialog-multi-actions-dark、dialog-scrollable-dark、dialog-stacked-dark（`packages/ui/test/browser/__screenshots__/overlays.test.tsx/`） | 有偏差，待确认 | 弹窗底 #1F1F1F、遮罩黑色 50%（D1 推不出）。订单页走查标注 5834:21941 写弹窗底 1F1F1F、5834:23108 写 2D2D2D，各处遮罩 50%–70% 不统一（D4 回写进 color.overlay.mask 说明与治理项）。 |
| ImageViewer 看大图 | 2 张：image-viewer-multi-dark、image-viewer-single-dark（`packages/ui/test/browser/__screenshots__/overlays.test.tsx/`） | 一致 | 黑底看图，夜间不变。示例内容图 SVG 的文字色改用设计变量（values.color.white），示例里不再写死十六进制颜色（评审 I2 顺带的守卫）。 |
| Menu 菜单 | 1 张：menu-default-dark（`packages/ui/test/browser/__screenshots__/overlays.test.tsx/`） | 一致 | 菜单底本身是深色（D2 暂保留），落在深色页面上对比偏弱但看得见。 |
| Sheet 半屏面板 | 2 张：sheet-auto-dark、sheet-max85-dark（`packages/ui/test/browser/__screenshots__/overlays.test.tsx/`） | 有偏差，待确认 | 面板底 #1F1F1F、标题 #F9F9F9、遮罩黑色 50%；分类页夜间帧 2102:33453 面板底是 #2D2D2D、遮罩 2102:33452 是 60%（各处不统一：订单页、疯抢页弹窗底 #1F1F1F），取值不改，证据写回 color.overlay.mask 与治理项。dark-review 测试 1 条（4 个断言）。 |
| Toast 轻提示 | 1 张：toast-basic-dark（`packages/ui/test/browser/__screenshots__/overlays.test.tsx/`） | 一致 | 轻提示底本身是深色（D2 暂保留）。两次生成之间这张有 ≤3 级的抖动（与浅色同一处），默认比较器不受影响。 |
| Swiper 轮播 | 2 张：swiper-default-dark、swiper-single-dark（`packages/ui/test/browser/__screenshots__/swiper.test.tsx/`） | 一致 | 示例图是内容图片，不压暗；指示点按 D2。示例内容图 SVG 的文字色改用设计变量（同上）。 |

### biz

| 组件 | 暗色截图（张数，目录） | 与夜间稿 | 偏差与处理 |
|---|---|---|---|
| AddToCartBar 加购栏 | 4 张：add-to-cart-bar-default-dark、add-to-cart-bar-empty-cart-dark、add-to-cart-bar-favorited-dark、add-to-cart-bar-out-of-stock-dark（`packages/biz/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 栏底 #1F1F1F、图标 #F9F9F9、加购按钮绿色不变；到货提醒禁用按钮 #1F723C。 |
| CouponCard 优惠券卡片 | 4 张：coupon-card-member-expanded-dark、coupon-card-member-use-dark、coupon-card-regular-claim-dark、coupon-card-regular-use-dark（`packages/biz/test/browser/__screenshots__/components.test.tsx/`） | 第一轮不一致，已修 | 第一轮会员券面额字 #955931 在变深的面额区上只有 2.45:1（D2 待拆）。修：拆成 member-accent（面额与门槛文字，夜间 #FFF4CB，4755:14956）与 member-use-text（「去使用」按钮文字，夜间 #77553A，4755:14981），新原始色 rank-gold.125。dark-review 测试 1 条。 |
| DingdongFeatures 叮咚特色 | 1 张：dingdong-features-default-dark（`packages/biz/test/browser/__screenshots__/components.test.tsx/`） | 第一轮不一致，已修 | 第一轮商品图看不见：商品图用 darken 把白底融进浅色卡片，夜间卡片变深后整张图被压没；示例的衬底写死 #F5F5F5，夜间是一块浅色底。修：混合模式开关 --ddmc-dark-blend（夜间 normal，商品图不压暗），示例衬底取页面底。首页夜间稿 1119:29254 的同款卡片还是白天配色，卡片底按 D2 的规则推出。dark-review 测试 2 条。 |
| DividerTitle 分隔标题 | 2 张：divider-title-default-dark、divider-title-recommend-dark（`packages/biz/test/browser/__screenshots__/components.test.tsx/`） | 有偏差，待确认 | 横线按规则 #2D2D2D；商详夜间稿的走查说明 3737:6444 第 5 条写「猜你喜欢标题的横线太亮，应该515151」，与「分割线 #2D2D2D 还是 #515151」同一问。 |
| IconGrid 金刚位 | 2 张：icon-grid-default-dark、icon-grid-with-indicator-dark（`packages/biz/test/browser/__screenshots__/components.test.tsx/`） | 第一轮不一致，已修 | 卡片底与页面底按 D2；图标是内容图片，不压暗。示例衬底原来写死 #F5F5F5，夜间外面一圈浅色（评审 I2，第一轮漏看）；评审修复轮改取页面底，浅色像素不变。 |
| IngredientBadge 配料徽章 | 2 张：ingredient-badge-clean-dark、ingredient-badge-default-dark（`packages/biz/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 彩色徽章不变。 |
| MemberBadge 会员徽章 | 3 张：member-badge-default-dark、member-badge-one-year-dark、member-badge-three-years-dark（`packages/biz/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 彩色徽章不变。 |
| MindBelt 心智腰封 | 1 张：mind-belt-default-dark（`packages/biz/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 通栏绿色渐变不变（商详夜间稿 2835:7906（未经 API 核对），D3）。 |
| ModuleTitle 模块标题 | 1 张：module-title-today-frenzy-dark（`packages/biz/test/browser/__screenshots__/components.test.tsx/`） | 第一轮不一致，已修 | 第一轮「今日疯抢」字形切图 #1A1A1A 看不见。修：四个字形换成 color.text.primary 的单色图层（对照表 #1A1A1A → #F9F9F9；首页夜间帧 1119:29568 的今日疯抢模块还是白天配色、没有改，不照它取），火焰切图不变。dark-review 测试 1 条。 |
| Price 价格 | 3 张：price-default-dark、price-integer-dark、price-with-extra-dark（`packages/biz/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 红色价格不变，单位 #999999。 |
| ProductCard 商卡 | 7 张：product-card-default-dark、product-card-double-col-dark、product-card-new-user-dark、product-card-out-of-stock-dark、product-card-single-col-dark、product-card-swimlane-dark、product-card-three-col-dark（`packages/biz/test/browser/__screenshots__/components.test.tsx/`） | 一致 | 与「我的-收藏」夜间商卡 7256:27749（白天 7256:27710）一致：卡底 #1F1F1F、标题 #F9F9F9、利益点 #999999、价格 #FF3133、加购绿；商品图白底不压暗（「商品图片蒙层」夜间 0%）；榜单横幅底 #FFC745 10% 两种模式相同（首页标注 3128:27878）。单位「/份」夜间稿是 #B2B2B2，本组件白天就取 #808080（辅助文字），夜间 #999999，属于白天就有的差别。展开箭头切图 #AAAAAA 夜间约 7.1:1，保持原样（治理项已列）。dark-review 测试 2 条。 |
| ProductInfoList 商品信息列表 | 1 张：product-info-list-default-dark（`packages/biz/test/browser/__screenshots__/components.test.tsx/`） | 第一轮不一致，已修 | 卡片底 #1F1F1F、分割线 #2D2D2D。示例衬底原来写死 #F5F5F5，夜间外面一圈浅色（评审 I2，第一轮漏看）；评审修复轮改取页面底。 |
| SearchBar 搜索栏 | 2 张：search-bar-default-dark、search-bar-without-ai-dark（`packages/biz/test/browser/__screenshots__/components.test.tsx/`） | 第一轮不一致，已修 | 搜索框底 #1F1F1F、搜索按钮 #2F2D30（首页夜间稿 1119:29968，D2）。示例衬底原来是写死的浅绿渐变 #E8F5E9 → #F5F5F5，夜间外面一圈浅色（评审 I2，第一轮漏看）；它代表首页头部的背景，评审修复轮按规则「背景图叠加60%的黑色」用 withImageDim 压暗、底端取页面底：浅色像素不变，夜间从约 #585D58 渐到 #0A0A0A。#E8F5E9 设计变量里没有，登记为示例颜色守卫的唯一例外。 |
| TodayFrenzy 今日疯抢 | 1 张：today-frenzy-default-dark（`packages/biz/test/browser/__screenshots__/components.test.tsx/`） | 第一轮不一致，已修 | 标题字形随 ModuleTitle 修好；模块底按 D2。示例衬底原来写死 #F5F5F5（评审 I2，第一轮漏看），评审修复轮改取页面底。第一格的翻牌卡切图自带白底，夜间是一块白色方块，没有夜间版，列进保持原样清单（Minor 2）。 |

### blocks

| 组件 | 暗色截图（张数，目录） | 与夜间稿 | 偏差与处理 |
|---|---|---|---|
| AdSlot 广告位 | 1 张：ad-slot-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 有偏差，待确认 | 默认占位图是整块白卡（内容图片，不压暗，D3），夜间是一块白卡；没有夜间版占位图，保持原样（治理项已列）。 |
| BottomActionBar 底部操作栏 | 2 张：bottom-action-bar-default-dark、bottom-action-bar-out-of-stock-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 同 AddToCartBar。 |
| CartHeader 购物车页头 | 3 张：cart-header-computed-dark、cart-header-default-dark、cart-header-free-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 第一轮不一致，已修 | 第一轮定位图标与箭头看不见（继承 body 文字色），随主题根节点的文字色修好；页头光晕的压暗按 D3（购物车标注 517:25910 写 54%，现在统一 60%，待确认）。 |
| CartItemGroup 购物车商品组 | 2 张：cart-item-group-default-dark、cart-item-group-with-expired-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 与购物车夜间帧一致：卡片 505:29009 #1F1F1F、商品行 505:29010 标题 #F9F9F9、规格 #999999、价格 #FF3133；未选中勾选按钮描边随 checkbox 改为 #999999。商品图区域是白底（夜间稿 505:29010 的「白底」#F9F9F9 同样是浅色），不压暗。dark-review 测试 1 条。 |
| CartSettleBar 结算栏 | 3 张：cart-settle-bar-computed-dark、cart-settle-bar-default-dark、cart-settle-bar-empty-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 与 505:29190 一致：栏底 #1F1F1F、「全选」#F9F9F9、未选中描边 #999999（510:29814）、去结算红色渐变不变（505:29216）。dark-review 测试 1 条。 |
| CategoryHeader 分类页头部 | 1 张：category-header-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 有偏差，待确认 | 搜索图标第一轮看不见（继承色），已修；渐变压暗 60%，分类页夜间稿 514:43092 是 80%（D3 已记，待确认）。 |
| CategoryView 分类主视图 | 1 张：category-view-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 左栏、商品列表按 D2（514:43114）。 |
| CheckoutAddressDelivery 收货地址 | 1 张：checkout-address-delivery-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 第一轮不一致，已修 | 第一轮页签中间的连接切图是白块。修：换成 color.bg.card 的单色图层（提单页夜间帧 6105:5797 是 #1F1F1F），右箭头切图 #808080 换成辅助图标色（夜间 #999999）。与 6105:5790/5791/5792 一致（卡片 #1F1F1F、页签条 #0C0C0C、选中页签 #1F1F1F）；「送货上门」夜间稿 6105:5793（未经 API 核对） 是 #FFFFFF，这里按对照表取 #F9F9F9。dark-review 测试 2 条。 |
| CheckoutMemberCard 绿卡开通卡片 | 1 张：checkout-member-card-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 按 D2（绿描边与浅字）。 |
| CheckoutPayBar 支付栏 | 1 张：checkout-pay-bar-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 栏底 #1F1F1F、红色按钮不变。 |
| CheckoutPriceDetail 价格明细 | 1 张：checkout-price-detail-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 第一轮不一致，已修 | 右箭头切图换成辅助图标色（#999999）；与 6105:5870 一致（卡片 #1F1F1F、行标题 #F9F9F9、立减红字）。dark-review 测试 1 条。 |
| CouponList 优惠券列表 | 2 张：coupon-list-available-dark、coupon-list-member-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 第一轮不一致，已修 | 会员券随 CouponCard 修好。 |
| Faq 常见问题 | 1 张：faq-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 按 D2（2835:8345）。 |
| HomeBanner 首页横幅 | 1 张：home-banner-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 内容图片，不压暗（1119:32134「商品图片蒙层」0%）。 |
| HomeFeatures 首页特色 | 1 张：home-features-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 第一轮不一致，已修 | 商品图随 DingdongFeatures 的混合模式开关修好。 |
| HomeHeader 首页头部 | 1 张：home-header-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 第一轮不一致，已修 | 第一轮示例衬底借主要文字色，夜间翻成浅色、白字看不见（楼层本身没问题）。修：示例衬底改固定深色（原始色 #1A1A1A）。 |
| HomeIconGrid 首页金刚位 | 1 张：home-icon-grid-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 按 D2。 |
| HomeTodayFrenzy 首页今日疯抢 | 1 张：home-today-frenzy-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 第一轮不一致，已修 | 标题字形随 ModuleTitle 修好。 |
| IngredientNutrition 配料营养 | 1 张：ingredient-nutrition-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 按 D2（2835:8241 等）。 |
| OrderActionBar 订单操作栏 | 3 张：order-action-bar-delivering-add-items-dark、order-action-bar-delivering-dark、order-action-bar-pending-payment-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 有偏差，待确认 | 次按钮描边按 D2；订单页走查标注「次要按钮描边都改为5号色（即515151）」（5834:21113），写进治理项。 |
| OrderInfoRows 订单信息 | 1 张：order-info-rows-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 有偏差，待确认 | 分割线按规则 #2D2D2D（夜间稿 6009:20832 与走查标注 5862:21682 都是 #515151，D2 已列）。 |
| OrderItemCorridor 商品泳道 | 2 张：order-item-corridor-default-dark、order-item-corridor-with-tags-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 按 D2；商品图上的灰色叠层是内容图片的处理，不变。 |
| OrderItem 订单商品 | 2 张：order-item-default-dark、order-item-with-refund-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 第一轮不一致，已修 | 按 D2。「不支持开发票」灰标签原来用页面底（夜间 #0C0C0C），与标签填充规则（7256:27809）不一致；评审修复轮改用 tag.bg-neutral-subtle，夜间 #2D2D2D，浅色不变（Minor 3）。 |
| OrderRewardEntry 鱼塘入口 | 1 张：order-reward-entry-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 彩色图标不变。 |
| OrderRiderPanel 骑手卡片 | 1 张：order-rider-panel-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 第一轮不一致，已修 | 第一轮在线联系、拨打电话切图（#1A1A1A）看不见。修：换成主要图标色的单色图层（没有夜间稿，按对照表 → #F9F9F9）。 |
| OrderStatusHeader 订单状态头部 | 1 张：order-status-header-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 标题 #F9F9F9。 |
| PageNotice 页面通知条 | 3 张：page-notice-default-dark、page-notice-white-button-dark、page-notice-with-action-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 与提单页夜间帧通知条 6105:5789 一致（底 #1F1F1F、绿字）。dark-review 测试 1 条。 |
| PriceEstimate 预估到手价 | 2 张：price-estimate-default-dark、price-estimate-multi-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 按 D2。 |
| ProductGallery 商品主图 | 2 张：product-gallery-default-dark、product-gallery-minimal-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 内容图片不压暗（D3）。 |
| ProductSummary 商品摘要 | 2 张：product-summary-default-dark、product-summary-minimal-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 有偏差，待确认 | 规格占位图标切图 #E6E6E6 第一轮是亮的浅灰，按对照表 #E6E6E6 → #2D2D2D 换成单色图层（新组件值 product-summary.spec-avatar-icon-color）。「真诚卡」切图是浅底，商详走查说明 3737:6444 第 8 条也说效果不好，没有夜间版，保持原样（治理项已列）。 |
| ProductWaterfall 瀑布流 | 1 张：product-waterfall-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 商卡同 ProductCard。 |
| ProfileAdRow 我的页广告行 | 1 张：profile-ad-row-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 图标是内容图片。 |
| ProfileBenefitBar 我的页权益栏 | 1 张：profile-benefit-bar-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 底 #1F1F1F、数字 #F9F9F9。 |
| ProfileHeader 我的页头部与会员卡 | 1 张：profile-header-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 第一轮不一致，已修 | 「我的」页没有夜间稿，按对照表与 D3 规则：第一轮设置、通知（#1A1A1A）与账号图标（#808080）看不见，换成主要/辅助图标色的单色图层；子卡底部的浅绿光晕是浅色带，先取对照表最接近的绿色描边一行 #1F723C（推不出）。会员卡底图叠 60%、金色按钮不变、按钮字 #77553A、状态字 #FFE3A0（dark-review 测试 1 条）。会员年限徽章是灰色渐变切图；「免配送费」子卡的底图白底画在图里，叠 60% 黑后是一块约 #666666 的中灰块、比旁边两张子卡亮（评审 Minor 1）；两张都没有夜间稿，保持原样（治理项已列）。 |
| ProfileOrderBelt 我的页订单带 | 2 张：profile-order-belt-default-dark、profile-order-belt-empty-badge-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 按 D2。 |
| ProfileServiceGrid 我的页服务宫格 | 1 张：profile-service-grid-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 图标是内容图片。 |
| PromoActivities 优惠活动 | 1 张：promo-activities-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 按 D2。 |
| PromoBar 促销栏 | 1 张：promo-bar-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 按 D2（金色券浅字、描边 #735520 待确认）。 |
| QualityTraceability 品控溯源 | 1 张：quality-traceability-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 第一轮不一致，已修 | 第一轮卡片是灰绿色浅块（白色 40% 提亮层叠在 #16301F 上）。修：提亮层夜间全透明；第二轮看到标题字（近黑深绿）在变深的卡片上 1.02:1，标题渐变取品牌绿、黑色叠加层全透明（5.31:1）。都没有夜间稿，照实标推不出。dark-review 测试 2 条。 |
| ReviewArea 评价区 | 1 张：review-area-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 按 D2；评价标签随 Tag 灰底改为 #2D2D2D。 |
| RichTextDetail 图文详情 | 1 张：rich-text-detail-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 内容图片不压暗。 |
| ServiceBar 服务栏 | 1 张：service-bar-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 按 D2。 |
| SoulRecipe 灵魂菜谱 | 1 张：soul-recipe-default-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 第一轮不一致，已修 | 第一轮难度图标切图（#1A1A1A）看不见，换成主要图标色的单色图层；封面是内容图片不压暗。 |
| PrimaryTemplate 一级页骨架 | 4 张：template-primary-cart-dark、template-primary-category-dark、template-primary-home-dark、template-primary-mine-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 第一轮不一致，已修 | 带整屏 16% 蒙层；底部导航随 TabBar 修好（图标、#1F1F1F 底）。 |
| SecondaryTemplate 二级页骨架 | 5 张：template-secondary-default-dark、template-secondary-immersive-backdrop-dark、template-secondary-immersive-dark、template-secondary-none-dark、template-secondary-standard-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 一致 | 带整屏 16% 蒙层；渐变页头压暗 60%（提单页夜间稿 6105:5784 是 54%），压暗层与渐变同一个 375×188 的盒子（6105:5782 与 6105:5784），盒底的硬边在夜间稿里同样存在（D3 评审 Minor 5，记录不改）。 |
| SheetTemplate 半屏面板骨架 | 4 张：template-sheet-auto-dark、template-sheet-default-dark、template-sheet-max85-dark、template-sheet-placeholder-dark（`packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`） | 有偏差，待确认 | 同 Sheet（面板底、遮罩待确认）。 |


## 业务页夜间稿上的设计走查标注（D4 新读到，与现在取值不同的交设计负责人）

D2、D3 用的是夜间帧里的图层取值；D4 又在各业务页的夜间稿旁边读到设计走查的文字标注（Figma API 读到的文字图层：在 D2 读下来的 16 个页面节点树缓存里按文字搜出，下表第一张里写进治理项的 10 个节点 2026-10-13 又逐个用 API 读过并登记；其余佐证节点取自缓存）。这些标注没有写进对照表页的规则，
与对照表或它的规则不一致的按裁定先取对照表与规则，标注写进治理项 `tokens.darkDerived` 的摘要一并请设计负责人定：

| 标注 | 节点 | 现在 |
|---|---|---|
| 「全局分割线均替换为5号色（即515151）」 | 选择收货地址 6887:1440、订单页 5862:21682（另有 5834:21145（未经 API 核对）、5834:23918（未经 API 核对） 等同义标注） | 按对照表页的规则「所有分割线在暗黑模式下都替换为6号色」取 `#2D2D2D`（D2 已提「#2D2D2D 还是 #515151」） |
| 「次要按钮描边都改为5号色（即515151）」 | 订单页 5834:21113 | 按 D2 |
| 「此类提示条的底色为5号色（即515151）」 | 订单页 5834:21153 | 深色通知条按 D2 暂保留 |
| 「所有背景色为#f5f5f5的弹窗，暗黑模式下背景色替换为6号色」；「弹窗背景色应为6号色」「弹窗背景色应为1F1F1F」 | 购物车 2310:69916；订单页 5834:23108、5834:21941 | 弹窗、半屏面板底取卡片底 `#1F1F1F`（白天是白底，不是 `#F5F5F5`） |
| 「输入框底色替换为6号色（即 2D2D2D）」 | 选择收货地址 6887:86373 | 文字类输入框底按对照表取页面底 `#0C0C0C` |
| 「背景图换切图，且暗黑模式下蒙54%的黑色蒙层」 | 购物车 517:25910、提单页 2310:68625 | 背景图压暗按规则统一 60%（D3） |
| 「猜你喜欢标题的横线太亮，应该515151」（商详走查说明第 5 条） | 3737:6444 | 分隔标题的横线按规则 `#2D2D2D` |

与现在一致、作为佐证的标注：「榜单背景色改为：#FFC745 10%（不区分白天、暗夜模式）」（首页 3128:27878，商卡榜单横幅底两种模式相同）、
「主色btn 内文字不做 反色」（疯抢 3864:33186（未经 API 核对））、「浅色模式下的纯白卡片底色，在暗黑模式下都需改为 1F1F1F」（订单页 5834:18325（未经 API 核对））、「箭头icon色值应为F9F9F9」（订单页 5862:42025（未经 API 核对））、
「当头部配置氛围图时，顶部区域屏蔽暗黑模式」（分类页 2308:60006（未经 API 核对），D3 已记，组件没有这个参数）。

## 保持原样的切图（没有夜间稿，进 tokens.darkDerived；评审修复轮后共 7 张）

| 切图 | 颜色 | 理由 |
|---|---|---|
| `packages/ui/src/tab-bar/assets/rank-selected.svg` | `#333333` 线条与金色渐变奖杯画在同一张图里 | 底部导航「榜单」选中态没有夜间稿、骨架没用到；换成单色图层会把渐变一起染掉（未选中的 `rank-default.svg` 是纯单色，评审修复轮已着色） |
| `packages/biz/src/product-card/assets/tag-expand.svg` | `#AAAAAA` | 商卡展开箭头，夜间卡片底上约 7.1:1，看得清 |
| `packages/blocks/src/profile-header/assets/member-years-badge.svg` | 灰色渐变 | 会员年限徽章底，「我的」页没有夜间稿 |
| `packages/blocks/src/profile-header/assets/subcard-delivery.png` | 白底插画 | 「免配送费」子卡底图，叠 60% 黑后是约 `#666666` 的中灰块，比旁边两张子卡亮；「我的」页没有夜间稿（评审 Minor 1） |
| `packages/biz/src/today-frenzy/assets/flip-card.svg` | 内嵌位图，白底卡面 | 今日疯抢翻牌卡，夜间是一块白色方块；首页夜间帧的今日疯抢模块没改（评审 Minor 2） |
| `packages/blocks/src/ad-slot/assets/placeholder.png` | 白底卡片 | 广告位默认占位图，内容图片不压暗（D3），夜间是一块白卡 |
| `packages/blocks/src/product-summary/assets/sincerity-card.png` | `#F0F0F0` 底 | 「真诚卡」切图，商详走查说明 3737:6444 第 8 条也说效果不好，没有夜间版 |

彩色徽标、插画与内容图片（绿卡徽标、AI 入口、疯抢火焰、福利图标、商品图、骑手头像等）按规则「彩色不变」「商品图片蒙层 0%」保持原样（D3 `assets-inventory.md` C 类）。
