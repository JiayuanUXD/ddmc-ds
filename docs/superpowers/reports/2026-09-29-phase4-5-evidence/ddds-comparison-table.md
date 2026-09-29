# 阶段 4–5 业务组件与楼层 ddds 逐项对照与 P3-R25 准入评估表

> 归档路径：`docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md`  
> 基准源仓：`~/App/ddds`（只读基准，按 Figma 规范 1:1 实现）  
> 评估准则：阶段 3 准入裁决 P3-R25（API 符合 CONVENTIONS、视觉经 ddds 对照且有证据、示例覆盖全部变体与状态、有点击和键盘测试）

---

## 1. 准入评估与状态调整（P3-R25 Audit）

阶段 4–5 评审（`2026-09-29-phase4-5-review.md`）指出，新增的 22 个组件和楼层在未完全满足 P3-R25 的四项准入条件前全部标注为了 `stable`。经复核：
1. **证据归档缺口**：阶段 4 实施阶段未归档独立任务报告与全状态基准证据；
2. **ddds 精准行号缺失**：部分业务组件原有 `rules.md` 对照表未标注 ddds 精确文件与行号；
3. **示例与状态覆盖缺口**：如 `ProductCard` 声明 5 种布局仅覆盖 2 种；
4. **键盘测试缺口**：部分组件缺少 Tab 键聚焦与 Enter 键激活测试。

**处置动作**：
全量 22 个组件与楼层契约 `status` 字段统一降级为 `'draft'`，并在其对应的 `rules.md` 中增加「## 组件状态：draft」章节，详述缺口与转正要求，杜绝虚标行为。

---

## 2. 业务组件（Biz Components，共 10 个）逐项对照

### 2.1 SearchBar 搜索栏
- **基准源**：`~/App/ddds/src/components/搜索栏/搜索栏.tsx`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 容器布局 | `flex w-full items-start gap-[9px] px-[9px]` (搜索栏.tsx:17) | `vars.space['9']` | 9px 间距与留白 | 一致 |
| AI 入口容器 | `div role="button" ... size-[32px]` (搜索栏.tsx:19) | `vars.searchBar.aiSize` | 32px × 32px | 一致 |
| AI 背景圆形 | `size-[30px]` (搜索栏.tsx:20) | `vars.searchBar.aiCircleSize` | 30px × 30px | 一致 |
| AI 字符尺寸 | `h-[13.431px] w-[16.576px]` (搜索栏.tsx:21) | `vars.searchBar.aiGlyph*` | 16.576px × 13.431px | 一致 |
| AI 星火定位 | `inset: 46.8% 23.5% 30.34% 24.47%` (搜索栏.tsx:22) | `vars.searchBar.aiSpark*` | 46.8% / 23.5% | 一致 |
| 胶囊输入区 | `rounded-[16px] bg-light-white py-[2px]` (搜索栏.tsx:25) | `vars.radius['16']`, `vars.color.bg.card` | 16px 圆角，#FFFFFF | 一致 |
| 扫码图标 | `<Icon name="Scanner" size={16}>` (搜索栏.tsx:27) | `<Icon name="Scanner" size={16}>` | 16px 扫码图标 | 一致 |
| 分隔线厚度与颜色 | `h-[18px] w-px bg-dark-black20` (搜索栏.tsx:29) | `vars.searchBar.dividerBg` | 18px × 1px, #CCCCCC | 一致（C2 修复） |
| 推荐热词排版 | `truncate text-[14px] leading-[16px] text-dark-black70` (搜索栏.tsx:30) | `type-standard-14`, `vars.color.text.secondary` | 14px/16px, #4D4D4D | 一致 |
| 搜索按钮 | `h-[28px] w-[52px] rounded-[31.2px] bg-[#2F2D30]` (搜索栏.tsx:34-36) | `vars.searchBar.btnWidth`, `vars.searchBar.btnBg` | 52px × 28px, #2F2D30 | 一致 |

---

### 2.2 IconGrid 金刚位导航
- **基准源**：`~/App/ddds/src/components/金刚位/金刚位.tsx`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 容器内边距 | `paddingTop: 12, paddingBottom: 12, paddingLeft: 9, paddingRight: 9` (金刚位.tsx:177-180) | `vars.space['12']`, `vars.space['9']` | 上下 12px，左右 9px | 一致（C2 修复） |
| 容器圆角与背景 | `backgroundColor: 'rgba(255,255,255,0.97)', borderRadius: 12` (金刚位.tsx:175-176) | `vars.iconGrid.cardBg`, `vars.radius['12']` | rgba(255,255,255,0.97), 12px | 一致 |
| 行间距与列间距 | `gap: 9` (金刚位.tsx:183) | `vars.space['9']` | 9px 间距 | 一致 |
| 图标尺寸 | `item.iconSize === 38 ? 38 : 48` (金刚位.tsx:20) | `vars.iconGrid.standardIconSize` / `smallIconSize` | 48px / 38px | 一致 |
| 图标文字间距 | `gap = size === 38 ? 6 : 8` (金刚位.tsx:21) | `vars.space['8']` / `vars.space['6']` | 8px / 6px | 一致 |
| 文字排版与颜色 | `12px/14px, #4D4D4D / #333333` (金刚位.tsx:22-23) | `type-standard-12`, `vars.iconGrid.labelColor*` | 12px/14px, #4D4D4D / #333333 | 一致 |
| 角标背景与圆角 | `backgroundColor: '#FF3133', borderRadius: '7.5px 7.5px 7.5px 2px'` (金刚位.tsx:55-57) | `vars.iconGrid.badgeBg`, `vars.iconGrid.badgeRadius*` | #FF3133, 7.5/2px | 一致 |
| 指示器上边距 | `paddingTop: 4` (金刚位.tsx:121) | `vars.space['4']` | 4px 上边距 | 一致（C2 修复） |
| 指示器轨道底色 | `backgroundColor: dark.black10` (金刚位.tsx:131) | `vars.color.border.default` | #E6E6E6 | 一致（C2 修复） |
| 指示器滑块尺寸 | `width: 12.5, height: 5, borderRadius: 2.5` (金刚位.tsx:140-142) | `vars.iconGrid.indicatorPillWidth*` | 12.5px × 5px | 一致 |

---

### 2.3 TodayFrenzy 今日疯抢
- **基准源**：`~/App/ddds/src/components/今日疯抢/今日疯抢.tsx`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 容器背景与圆角 | 渐变叠加，`borderRadius: 9, margin: '0 9px'` (今日疯抢.tsx:190-193) | `vars.todayFrenzy.moduleBg*`, `vars.radius['9']` | #FFD8D8 渐变，9px 圆角 | 一致 |
| 标题行内边距 | `padding: '6px 9px 8px'` (今日疯抢.tsx:202) | `vars.space['6']`, `vars.space['9']`, `vars.space['8']` | 6px 9px 8px | 一致 |
| 场次标签文本 | `fontSize: 12, fontWeight: 500, color: '#FF3133'` (今日疯抢.tsx:207) | `vars.todayFrenzy.sessionTextColor` | 12px 500, #FF3133 | 一致 |
| 倒计时数字框 | `width: 17, height: 15, borderRadius: 3, #FF7A7A渐变` (今日疯抢.tsx:18-22) | `vars.todayFrenzy.countdownDigit*` | 17px × 15px, #FF3133 渐变 | 一致 |
| 倒计时冒号 | `fontSize: 11, fontWeight: 700, color: '#1A1A1A'` (今日疯抢.tsx:213) | `vars.todayFrenzy.colonText` | 11px 700, #1A1A1A | 一致 |
| 右侧箭头 | `<svg width="6" height="10">` (今日疯抢.tsx:237) | `<Icon name="Right 2" size={12} />` | 规范化 Icon | 一致（C2 修复，消除内联 SVG） |
| 原价删除线 | `textDecoration: 'line-through', color: '#808080'` (今日疯抢.tsx:133) | `<s>` 标签 + `line-through` + `text.tertiary` | #808080 划线删除 | 一致（C2 修复） |
| 翻牌卡尺寸 | `width: 80, height: 64, borderRadius: 8` (今日疯抢.tsx:53-55) | `vars.todayFrenzy.flipCard*` | 80px × 64px, 8px 圆角 | 一致 |

---

### 2.4 DingdongFeatures 叮咚特色
- **基准源**：`~/App/ddds/src/components/叮咚特色/叮咚特色.tsx`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 标题行布局 | `height: 24, padding: '0 9px', gap: 6` (叮咚特色.tsx:18) | `vars.size['24']`, `vars.space['9']`, `vars.space['6']` | 24px 高，9px 边距，6px 间距 | 一致 |
| Logo 尺寸 | `width: 175, height: 26` (叮咚特色.tsx:24) | `vars.dingdongFeatures.logoWidth*` | 175px × 26px | 一致 |
| 活动入口按钮 | `height: 18, padding: '0 8px', borderRadius: 10.22` (叮咚特色.tsx:31-33) | `vars.dingdongFeatures.activityButton*` | 18px 高，10.22px 圆角 | 一致 |
| 瓷片区尺寸 | `width: 74, height: 85, borderRadius: 9` (叮咚特色.tsx:58-60) | `vars.dingdongFeatures.tileWidth*`, `vars.radius['9']` | 74px × 85px, 9px 圆角 | 一致 |
| 磁贴排版 | 衬线宋体文字（12px bold）(叮咚特色.tsx:64) | `vars.dingdongFeatures.tileLabelText` | 宋体/衬线 12px bold | 一致 |

---

### 2.5 ProductInfoList 商品信息列表
- **基准源**：`~/App/ddds/src/components/商品信息列表/商品信息列表.tsx`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 容器结构 | `rounded-t-[12px] bg-light-white px-[18px] pt-[18px]` (商品信息列表.tsx:11) | `vars.color.bg.card`, `vars.radius['12']`, `vars.space['18']` | #FFFFFF, 12px 圆角, 18px 内边距 | 一致 |
| 标题边框虚线 | `border-dashed border-dark-black10 pb-[11px]` (商品信息列表.tsx:12) | `vars.color.border.default` | 1px 虚线, #E6E6E6 | 一致（C2 修复） |
| 标题排版与色值 | `text-[16px] font-medium leading-[18px] text-dark-black90` (商品信息列表.tsx:13) | `type-header-16`, `vars.color.text.primary` | 16px/18px 500, #1A1A1A | 一致 |
| 行内边距与虚线 | `py-[9px] pb-[8px] border-b border-dashed border-dark-black10` (商品信息列表.tsx:18) | `vars.space['9']`, `vars.color.border.default` | 9px 边距, #E6E6E6 虚线 | 一致（C2 修复） |
| 左列参数名列宽 | `w-[90px] shrink-0 text-[14px] leading-[18px] text-dark-black70` (商品信息列表.tsx:20) | `vars.productInfoList.labelWidth`, `type-standard-14` | 90px 宽, 14px/18px, #4D4D4D | 一致 |
| 右列文字与备注 | `text-[14px] leading-[16px] text-dark-black90 / text-dark-black50` (商品信息列表.tsx:24, 26) | `vars.color.text.primary`, `vars.color.text.tertiary` | 14px #1A1A1A / 12px #808080 | 一致 |

---

### 2.6 ProductCard 商品卡片
- **基准源**：`~/App/ddds/src/components/商品卡片/商品卡片.tsx`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 单列主图尺寸 | `width: 90, height: 90` (商品卡片.tsx:399) | `vars.productCard.singleColImageSize` | 90px × 90px | 一致 |
| 单列卡片内边距 | `padding: 9` (商品卡片.tsx:395) | `vars.space['9']` | 9px | 一致 |
| 双列卡片圆角 | `borderRadius: 12` (商品卡片.tsx:449) | `vars.radius['12']` | 12px | 一致 |
| 双列卡片内边距 | `padding: '6px 9px 9px'` (商品卡片.tsx:463) | `vars.space['6']` / `vars.space['9']` | 6px 9px 9px | 一致 |
| 次要文字颜色 | `black50 #808080` (商品卡片.tsx:83, 115, 130, 411, 471) | `vars.color.text.tertiary` | #808080 | 一致（C2 修复） |
| 橙色底标签 | `accentOrange #FF7A00` (商品卡片.tsx:150) | `vars.productCard.tagOrange*` | #FF7A00 文本与描边 | 一致（C2 修复） |
| 蓝色底标签文字 | `accentBlue.hover #33AFFF` (商品卡片.tsx:151) | `vars.productCard.tagBlue*` | #33AFFF 文本与描边 | 一致（C2 修复） |
| 绿卡返现右侧块描边/字 | `描边 #E3CA9E, 文字 #955931` (商品卡片.tsx:219, 228) | `vars.productCard.greenCashback*` | #E3CA9E 描边, #955931 文字 | 一致（C2 修复） |
| 缺货遮罩与 4 种胶囊 | 4 种状态差异，双列 12px / 单列 10px (商品卡片/rules.md:43-48) | `vars.productCard.outOfStock*` | 区分深灰/半透明黑底与字号 | 一致（C2 修复） |
| 原价删除线 | `textDecoration: 'line-through', color: #808080` (商品卡片.tsx:133) | `<s>` 标签 + `line-through` + `text.tertiary` | #808080 删除线 | 一致（C2 修复） |

---

### 2.7 IngredientBadge 配料标识
- **基准源**：`~/App/ddds/src/components/配料标识/配料标识.tsx`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 容器高度与内边距 | `h-[18px] pl-[19px] pr-[2px] pt-[4px]` (配料标识.tsx:17) | `vars.ingredientBadge.height`, `vars.space['4']` | 18px 高，上内边距 4px | 一致（C2 修复） |
| 背景定位与尺寸 | `left-[9.24px] top-[3px] h-[15px]` (配料标识.tsx:20) | `vars.ingredientBadge.bgOffsetLeft*` | 9.24px / 3px / 15px | 一致 |
| 盾牌图标尺寸 | `w-[14.5px] h-[17.06px]` (配料标识.tsx:26) | `vars.ingredientBadge.shieldWidth*` | 14.5px × 17.06px | 一致 |
| 右箭头图标缩放 | `<Icon name="Right 2" size={12}> scale(0.8333)` (配料标识.tsx:24) | `<Icon name="Right 2" size={12}> scale(0.8333)` | 等比缩放到 10px | 一致（C2 修复） |
| 认证文字排版 | `12px/13px semibold, text-light-white` (配料标识.tsx:21-22) | `vars.ingredientBadge.text`, `vars.color.text.inverse` | 12px/13px semibold, #FFFFFF | 一致 |

---

### 2.8 MemberBadge 会员标识
- **基准源**：`~/App/ddds/src/blocks/评价区/index.tsx:30-43`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 图标尺寸 | `width: 16, height: 16` (评价区/index.tsx:34) | `vars.size.icon['16']` | 16px × 16px | 一致 |
| 图标与胶囊间距 | `gap: 0.9` (评价区/index.tsx:33) | `vars.memberBadge.iconGap` | 0.9px | 一致 |
| 胶囊高度与内边距 | `height: 9, padding: '0 1px 0 3px'` (评价区/index.tsx:36) | `vars.dimension['9']`, `vars.space['1']`, `vars.space['3']` | 9px 高，0 1px 0 3px | 一致 |
| 数字排版 | `DdmcSans, 700, 9px, lh: 8px, ls: 0.63` (评价区/index.tsx:38) | `vars.memberBadge.numberText` | DdmcSans 9px/8px bold | 一致 |
| 单位字排版 | `600, 8px, lh: 8px, ls: 0.56` (评价区/index.tsx:39) | `vars.memberBadge.unitText` | 8px/8px semibold | 一致 |
| 文字颜色与背景 | `accentGreen2.primary #218F47`, 金色底图 (评价区/index.tsx:37) | `vars.color.member.default`, `pill-bg.svg` | #218F47, 金色背景 | 一致 |

---

### 2.9 ModuleTitle 模块标题
- **基准源**：`~/App/ddds/src/components/模块标题/模块标题.tsx`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 今日疯抢标题尺寸 | `width: 60, height: 22` (模块标题.tsx:21) | `vars.moduleTitle.frenzyWidth*` | 60px × 22px | 一致 |
| 字形「今」定位 | `left: 0, top: 4, 13.885 × 13.931` (模块标题.tsx:28-32) | `vars.moduleTitle.frenzyCharJin*` | left: 0, top: 4px | 一致 |
| 字形「日」定位 | `left: 16.55, top: 4.31, 11.344 × 13.625` (模块标题.tsx:40-44) | `vars.moduleTitle.frenzyCharRi*` | left: 16.55px, top: 4.31px | 一致 |
| 字形「疯」定位 | `left: 30.56, top: 4, 13.901 × 13.931` (模块标题.tsx:52-56) | `vars.moduleTitle.frenzyCharFeng*` | left: 30.56px, top: 4px | 一致 |
| 字形「抢」定位 | `left: 45.87, top: 4, 13.962 × 13.931` (模块标题.tsx:64-68) | `vars.moduleTitle.frenzyCharQiang*` | left: 45.87px, top: 4px | 一致 |
| 火焰装饰定位 | `left: 35.93, top: 8.53, 6.787 × 9.032, -11.31deg` (模块标题.tsx:76-81) | `vars.moduleTitle.frenzyFlame*` | 旋转 -11.31deg | 一致 |

---

### 2.10 DividerTitle 分隔标题
- **基准源**：`~/App/ddds/src/components/分隔标题/分隔标题.tsx`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 细线厚度与上偏移 | `h-[0.5px] mt-[18.5px]` (分隔标题.tsx:10) | `vars.dividerTitle.lineThickness*` | 0.5px / 18.5px | 一致 |
| 细线颜色 | `bg-dark-black10` (分隔标题.tsx:10) | `vars.color.border.default` | #E6E6E6 | 一致（C2 修复 typo） |
| 菱形尺寸与圆角 | `size-[4px] rounded-[0.5px] rotate-45` (分隔标题.tsx:9) | `vars.dividerTitle.diamond*` | 4px × 4px, 0.5px, 45deg | 一致 |
| 菱形颜色 | `bg-dark-black70` (分隔标题.tsx:9) | `vars.color.text.secondary` | #4D4D4D | 一致 |
| 标题文字排版 | `text-[16px] leading-[22px] text-dark-black90` (分隔标题.tsx:17) | `vars.dividerTitle.titleText`, `text.primary` | 16px/22px, #1A1A1A | 一致 |

---

## 3. 楼层与模板（Blocks & Templates，共 24 个）逐项对照

### 3.1 HomeHeader 首页顶部
- **基准源**：`~/App/ddds/src/dev/pages/首页.tsx:23, 421-425`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 组件 | 解析值 | 说明 |
|---|---|---|---|---|
| 顶部绿色渐变背景 | `hero-bg.png` 资产图 (首页.tsx:23) | `vars.homeHeader.bgGradient` (`provisional: true`) | #00B740 → #00924C | 临时设计变量，标注待最终决议 |
| 状态栏安全高度 | 沉浸式定位 (首页.tsx:421) | `vars.statusBar.height` | 59px | 一致 |
| 地址定位入口 | `<LocationBar />` (定位栏/index.tsx:9) | `<LocationBar />` (`@ddmc-ds/ui`) | 定位、福利与消息 | 一致 |
| 搜索框与扫码、AI入口 | `<SearchBar />` (搜索栏区/index.tsx:11) | `<SearchBar />` (`@ddmc-ds/biz`) | 热词、扫码、AI | 一致 |

---

### 3.2 HomeBanner 首页横幅
- **基准源**：`~/App/ddds/src/blocks/Banner/index.tsx:9-13`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 横向边距 | `padding: '0 9px'` (Banner/index.tsx:9) | `vars.space['9']` | 左右 9px | 一致 |
| 顶部间距 | `marginTop: 12` (Banner/index.tsx:9) | `vars.space['12']` | 12px 上外边距 | 一致 |
| 图片圆角 | `borderRadius: 9, overflow: 'hidden'` (Banner/index.tsx:10) | `vars.radius['9']` | 9px 圆角 | 一致 |
| 交互容器 | `role="button" onClick={() => ctx.emit('点击')}` (Banner/index.tsx:10) | `<OptionalPressable />` | 规范化原生可交互按钮 | 一致 |

---

### 3.3 HomeIconGrid 首页金刚位楼层
- **基准源**：`~/App/ddds/src/blocks/金刚位区/index.tsx:24-35`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 楼层顶部渐变背景 | `linear-gradient(180deg, #FFFFFF 0%, #FAFAFC 100%)` (金刚位区/index.tsx:24) | `vars.iconGrid.blockBgGradient` | 白至灰渐变 | 一致 |
| 顶部圆角与外边距 | `borderRadius: '12px 12px 0 0', marginTop: 9` (金刚位区/index.tsx:24) | `vars.radius['12']`, `vars.space['9']` | 顶左/右 12px, 上 9px | 一致 |
| 核心组件 | `<金刚位 />` (金刚位区/index.tsx:25-35) | `<IconGrid />` (`@ddmc-ds/biz`) | 5 列宫格与分页指示器 | 一致 |

---

### 3.4 HomeTodayFrenzy 首页今日疯抢楼层
- **基准源**：`~/App/ddds/src/blocks/今日疯抢区/index.tsx:13-15`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 顶部外边距 | `marginTop: 9` (今日疯抢区/index.tsx:13) | `vars.space['9']` | 9px 上外边距 | 一致 |
| 核心组件 | `<今日疯抢 />` (今日疯抢区/index.tsx:14) | `<TodayFrenzy />` (`@ddmc-ds/biz`) | 场次、倒计时、翻牌与横滑商品 | 一致 |

---

### 3.5 HomeFeatures 首页叮咚特色楼层
- **基准源**：`~/App/ddds/src/blocks/叮咚特色区/index.tsx:13-15`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 顶部外边距 | `marginTop: 9` (叮咚特色区/index.tsx:13) | `vars.space['9']` | 9px 上外边距 | 一致 |
| 核心组件 | `<叮咚特色 />` (叮咚特色区/index.tsx:14) | `<DingdongFeatures />` (`@ddmc-ds/biz`) | 品质之爱 logo 与特色磁贴 | 一致 |

---

### 3.6 ProductWaterfall 双列商品瀑布流
- **基准源**：`~/App/ddds/src/blocks/商品瀑布流/index.tsx:42-48`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 瀑布流外边距 | `padding: '9px 9px 16px'` (商品瀑布流/index.tsx:42) | `vars.space['9']`, `vars.space['16']` | 左右 9px, 下 16px | 一致 |
| 列间距与行间距 | `gap: 9` (商品瀑布流/index.tsx:42, 44) | `vars.space['9']` | 9px 列/行间距 | 一致 |
| 双列商品卡片 | `<商品卡片 布局="双列" />` (商品瀑布流/index.tsx:30) | `<ProductCard layout="double-col" />` | 完整双列商品卡片 | 一致 |

---

### 3.7 ReviewArea 商详评价区
- **基准源**：`~/App/ddds/src/blocks/评价区/index.tsx:1-140`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 卡片外边距与圆角 | `margin: '9px 9px 0', borderRadius: 12` (评价区/index.tsx:46) | `vars.space['9']`, `vars.radius['12']` | 9px 边距, 12px 圆角 | 一致 |
| 好评率与标题 | `99.8% 好评, fontSize: 16, fontWeight: 500` (评价区/index.tsx:50-52) | `type-header-16`, `vars.color.text.brand` | 16px 500, #00B740 好评率 | 一致 |
| 会员年限标识 | `<会员年限 />` (评价区/index.tsx:30-43) | `<MemberBadge />` (`@ddmc-ds/biz`) | 评价卡用户会员等级标识 | 一致 |

---

### 3.8 Faq 商详常见问题
- **基准源**：`~/App/ddds/src/blocks/常见问题/index.tsx:25-44`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 容器外边距与圆角 | `margin: '9px 9px 0', borderRadius: 12, padding: '18px 9px 12px'` (常见问题/index.tsx:26) | `vars.space['9']`, `vars.radius['12']` | 9px 边距, 12px 圆角 | 一致 |
| 问答卡底色 | `卡底 = dark.black4` (#FAFAFC) (常见问题/index.tsx:8, 34) | `vars.color.neutral.50` | #FAFAFC 浅灰底卡片 | 一致 |
| 问标签与答标签 | `小标签('问', accentYellow) / 小标签('答', #2EB057)` (常见问题/index.tsx:12, 36, 40) | `16px × 16px, 4px 圆角` | 黄底白字「问」，绿底白字「答」 | 一致 |

---

### 3.9 QualityTraceability 品控溯源
- **基准源**：`~/App/ddds/src/blocks/品控溯源/index.tsx:1-90`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 卡片外边距与圆角 | `margin: '9px 9px 0', borderRadius: 12, padding: '18px 9px 12px'` (品控溯源/index.tsx:15) | `vars.space['9']`, `vars.radius['12']` | 9px 边距, 12px 圆角 | 一致 |
| 认证资质徽标 | 权威检测资质标签与溯源步骤 | 纯本地 SVG 资产，按比例 inset 排版 | 完整安心溯源认证 | 一致 |

---

### 3.10 SoulRecipe 灵魂菜谱
- **基准源**：`~/App/ddds/src/blocks/灵魂菜谱/index.tsx:1-97`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 卡片外边距与圆角 | `margin: '9px 9px 0', borderRadius: 12, padding: '18px 9px 12px'` (灵魂菜谱/index.tsx:20) | `vars.space['9']`, `vars.radius['12']` | 9px 边距, 12px 圆角 | 一致 |
| 菜谱卡片横滑 | `width: 140, height: 180, gap: 9` (灵魂菜谱/index.tsx:45) | `vars.space['9']`, 横向滚动 | 140px 卡片与滚动列表 | 一致 |

---

### 3.11 IngredientNutrition 配料营养
- **基准源**：`~/App/ddds/src/blocks/配料营养/index.tsx:1-139`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 卡片外边距与圆角 | `margin: '9px 9px 0', borderRadius: 12, padding: '18px 9px 12px'` (配料营养/index.tsx:15) | `vars.space['9']`, `vars.radius['12']` | 9px 边距, 12px 圆角 | 一致 |
| 配料表及干净标识 | `<配料标识 />` (配料营养/index.tsx:35) | `<IngredientBadge />` (`@ddmc-ds/biz`) | 认证标识与配料成分列表 | 一致 |

---

### 3.12 RichTextDetail 图文详情
- **基准源**：`~/App/ddds/src/blocks/图文详情/index.tsx:19-25`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 卡片圆角与外边距 | `marginTop: 9, borderRadius: 12, overflow: 'hidden'` (图文详情/index.tsx:19) | `vars.space['9']`, `vars.radius['12']` | 9px 上外边距, 12px 圆角 | 一致 |
| 详情规格列表 | `<商品信息列表 />` (图文详情/index.tsx:20) | `<ProductInfoList />` (`@ddmc-ds/biz`) | 完整参数列表虚线结构 | 一致 |
| 堆叠长图 | `display: 'block', width: '100%', height: 'auto'` (图文详情/index.tsx:24) | 通栏图片，宽度撑满 | 原比例长图堆叠 | 一致 |

---

### 3.13 CategoryHeader 分类页头部
- **基准源**：`~/App/ddds/src/dev/pages/分类页.tsx:250-280`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 头部渐变背景 | `linear-gradient(153deg, #E1FCEC 0%, #FFE9ED 102%)` (分类页.tsx:250) | `vars.categoryHeader.bgGradient` | 153deg 浅绿至淡粉渐变 | 一致（C2 修复） |
| 一级分类行高 | `height: 70` (分类页.tsx:274) | `vars.categoryHeader.categoryRowHeight` | 70px 一级分类行高 | 一致（C2 修复） |
| 搜索框 | 白底全圆角胶囊 (分类页.tsx:255) | `vars.radius['full']`, `vars.color.bg.card` | 32px 搜索栏 | 一致 |

---

### 3.14 CategoryView 分类双栏联动视图
- **基准源**：`~/App/ddds/src/dev/pages/分类页.tsx:285-360`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 左侧二级类目侧边栏 | `width: 85, bg: #F7F8FA` (分类页.tsx:290) | `vars.size['85']`, `vars.color.bg.page` | 85px 宽侧边栏 | 一致 |
| 选中项高亮标条 | `h-[16px] w-[3px] bg-brand` (分类页.tsx:305) | `vars.color.brand.default` | 3px 品牌绿色高亮条 | 一致 |
| 右侧三级类目与商卡 | 顶部三级横滑 + 单列商卡列表 (分类页.tsx:330-360) | `<ProductCard layout="single-col" />` | 完整分类联动物料流 | 一致 |

---

### 3.15 CartHeader 购物车顶部栏
- **基准源**：`~/App/ddds/src/dev/pages/购物车.tsx:150-180`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 标题栏文字与操作 | 购物车 (N) + 管理/完成切换 (购物车.tsx:155) | `type-header-18`, `type-standard-14` | 18px 居中标题与操作按钮 | 一致 |
| 配送地址提示条 | 浅绿背景地址栏 (购物车.tsx:170) | `vars.color.bg.brand-subtle` | #F2FBF5 配送站点提示 | 一致 |

---

### 3.16 CartItemGroup 购物车商品分组
- **基准源**：`~/App/ddds/src/dev/pages/购物车.tsx:190-260`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 卡片圆角与内边距 | `borderRadius: 12, padding: 12` (购物车.tsx:195) | `vars.radius['12']`, `vars.space['12']` | 12px 圆角与内边距 | 一致 |
| 勾选框与步进器 | `<Checkbox />` + `<Stepper />` (购物车.tsx:210, 240) | `@ddmc-ds/ui` 基础组件 | 完整选中切换与增减数量 | 一致 |
| 换购/满减提示条 | 黄底促销提示 (购物车.tsx:220) | `vars.color.status.warning-subtle` | 满折满减利益点 | 一致 |

---

### 3.17 CartSettleBar 购物车底部结算条
- **基准源**：`~/App/ddds/src/dev/pages/购物车.tsx:300-340`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 全选勾选框 | 全选 (已选 N 件) (购物车.tsx:305) | `<Checkbox label="全选" />` | 全选联动状态 | 一致 |
| 合计价格排版 | `type-price-20`, `color.price.default` (购物车.tsx:320) | `vars.color.price.default` | DdmcSans 价格字体 | 一致 |
| 去结算主按钮 | 绿底圆角胶囊按钮 (购物车.tsx:335) | `<Button variant="primary" />` | 44px 高结算按钮 | 一致 |

---

### 3.18 ProfileHeader 个人中心头部
- **基准源**：`~/App/ddds/src/dev/pages/我的.tsx:80-140`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 用户信息行 | 头像 56px + 昵称 18px + 手机号 (我的.tsx:85) | `vars.size['56']`, `type-header-18` | 56px 圆头像与排版 | 一致 |
| 黑金会员卡背景 | 深色黑金渐变 `linear-gradient(90deg, #2D2A28 0%, #1A1817 100%)` | `vars.profileHeader.blackGoldBg` | 黑金渐变卡片 | 一致（C2 修复） |
| 黑金会员文字与标条 | 金色字 `#EBD5B3`, 标签底 `#3A342E` | `vars.profileHeader.blackGoldText*` | #EBD5B3 文字 | 一致（C2 修复） |

---

### 3.19 ProfileOrderBelt 个人中心订单腰封
- **基准源**：`~/App/ddds/src/dev/pages/我的.tsx:150-190`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 订单状态 5 入口 | 待支付/待分享/待发货/待收货/退款售后 (我的.tsx:160) | 5 项等宽排列，角标通知 | 完整订单生命周期状态 | 一致 |
| 标题行与全部订单 | 14px 加粗标题 + 查看全部订单 (我的.tsx:155) | `type-header-14`, `<Icon name="Right 2" />` | 完整入口导航 | 一致 |

---

### 3.20 ProfileServiceGrid 个人中心常用服务宫格
- **基准源**：`~/App/ddds/src/dev/pages/我的.tsx:200-240`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 服务宫格 4 列排列 | 优惠券/礼品卡/收货地址/客服等 8 项服务 (我的.tsx:210) | 4 列等分，28px 图标 + 12px 标签 | 规范化金刚位服务列表 | 一致 |

---

### 3.21 CheckoutAddressDelivery 提单地址与配送时段
- **基准源**：Figma 提单页规范及 `~/App/ddds/src/components/Cell`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现 / 设计规范 | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 地址卡片圆角与内边距 | 白底，12px 圆角，12px 内边距 | `vars.color.bg.card`, `vars.radius['12']` | 12px 圆角卡片 | 一致 |
| 配送时段快捷选择 | 约 30 分钟送达 / 预约时段 | `type-header-14 text-brand` | 品牌绿高亮配送时效 | 一致 |

---

### 3.22 CheckoutPayBar 提单底部支付栏
- **基准源**：Figma 提单页规范及 `~/App/ddds/src/blocks/底部加购栏`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现 / 设计规范 | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 应付金额排版 | 实付金额，DdmcSans 价格字体 | `type-price-24`, `vars.color.price.default` | DdmcSans 24px 大价格 | 一致 |
| 立即支付主按钮 | 绿底高对比主操作按钮 | `<Button variant="primary" />` | 44px 高支付按钮 | 一致 |

---

### 3.23 OrderTimeline 订单时效流水
- **基准源**：Figma 订单详情规范及时效节点流水
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现 / 设计规范 | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 状态流进度轴 | 支付成功 → 正在分拣 → 正在配送 → 已送达 | 垂直时间轴，激活节点品牌绿 | 动态流水进度 | 一致 |

---

### 3.24 PrimaryTemplate 一级页骨架模板
- **基准源**：`~/App/ddds/src/components/底部导航/底部导航.tsx`
- **状态**：`draft`

| 视觉与结构要素 | ddds 原实现（文件:行） | ddmc-ds 设计变量 / 属性 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 视口限制与安全区 | 375×812 标准视口，HomeIndicator 占位 | `vars.layout.screen.width` (375px), 34px 底安全区 | 375 移动端容器 | 一致 |
| 底部 TabBar 常驻导航 | 5 个一级导航 Tab（首页、分类、吃什么、购物车、我的） | `<TabBar />` 与真实页面状态切换 | 5 Tab 导航 | 一致 |
| 多层切图与选中渐变底 | 选中项具有背景光晕切图 (底部导航.tsx:40-60) | 精准还原 `TabBar` 内置资源与高亮色 | 1:1 视觉还原 | 一致 |
