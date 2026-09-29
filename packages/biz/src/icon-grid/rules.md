# IconGrid 金刚位导航组件

> 对应 ddds 源实现：`~/App/ddds/src/components/金刚位/金刚位.tsx`（Figma node: `1826:3646`）

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 契约与实现载荷一致性：Track 3 正在规范 `onItemPress` 事件载荷声明；
- 视觉偏差校正：上下 padding 已校正为 12px，指示器上 padding 已校正为 4px，轨道底色已校正为 #E6E6E6（金刚位.tsx:121, 131, 177-178）；
- 证据与行号：已在对照表中补齐精准 ddds 行号引用；
- 转为 stable 的条件：完成事件载荷一致性校验，归档完整变体与状态截图基准。

## 对照表

| 功能点 / 结构 | ddds 原实现（`金刚位.tsx`） | ddmc-ds 重构实现（`IconGrid.tsx`） | 差异与重构理由 |
|-------------|--------------------------|-----------------------------------|---------------|
| 容器内边距 | `paddingTop: 12, paddingBottom: 12, paddingLeft: 9, paddingRight: 9` (金刚位.tsx:177-180) | `paddingTop/Bottom: vars.space['12'], paddingLeft/Right: vars.space['9']` | 精准还原 12px 内边距（C2 修复） |
| 容器样式 | `backgroundColor: 'rgba(255,255,255,0.97)', borderRadius: 12, gap: 9` (金刚位.tsx:175-176, 183) | `backgroundColor: vars.iconGrid.cardBg, borderRadius: vars.radius['12'], gap: vars.space['9']` | 消除硬编码，改用 tokens |
| 宫格单元项 | `div onClick={item.onClick}` (金刚位.tsx:26) | 原生 `button type="button"`，具有完整无障碍名称与键盘 Tab/Enter 交互 | 提升 a11y 标准 |
| 图标尺寸 | `item.iconSize === 38 ? 38 : 48` (金刚位.tsx:20) | `vars.iconGrid.smallIconSize` 与 `vars.iconGrid.standardIconSize` | 尺寸由 token 驱动 |
| 角标样式 | `backgroundColor: '#FF3133', borderRadius: '7.5px 7.5px 7.5px 2px', border: '0.6px solid white'` (金刚位.tsx:55-58) | `vars.iconGrid.badgeBg`, `vars.iconGrid.badgeRadiusRound`, `vars.iconGrid.badgeRadiusSharp` 等 | 消除硬编码并精准还原 |
| 标签排版 | `fontFamily: FONT, fontSize: 12, lineHeight: '14px', color: #4D4D4D / #333333` (金刚位.tsx:22-23) | `type-standard-12` 工具类 + `vars.iconGrid.labelColorStandard` / `vars.iconGrid.labelColorSmall` | 统一文字排版规范 |
| 分页指示器间距与底色 | `paddingTop: 4`, 轨道底色 `dark.black10` (#E6E6E6) (金刚位.tsx:121, 131) | `paddingTop: vars.space['4']`, `vars.color.border.default` (#E6E6E6) | 精准还原 4px 与 #E6E6E6（C2 修复） |
| 分页指示器滑块 | 轨道 22px，滑块 12.5px，基于偏移量过渡 (金刚位.tsx:110-146) | 纯 token calc 计算 `left` 偏移，无硬编码 | 逻辑与视觉 1:1 还原 |
| 回调签名 | `onClick?: () => void` (金刚位.tsx:27) | `onItemPress?: (payload: { id: string; label: string }) => void` | 遵循单一对象回调参数契约 |
