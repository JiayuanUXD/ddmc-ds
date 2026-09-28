# IconGrid 金刚位导航组件

> 对应 ddds 源实现：`~/App/ddds/src/components/金刚位/`（Figma node: `1826:3646`）

## 对照表

| 功能点 / 结构 | ddds 原实现（`金刚位.tsx`） | ddmc-ds 重构实现（`IconGrid.tsx`） | 差异与重构理由 |
|-------------|--------------------------|-----------------------------------|---------------|
| 容器样式 | `backgroundColor: 'rgba(255,255,255,0.97)', borderRadius: 12, padding: 12px 9px, gap: 9` | `backgroundColor: vars.iconGrid.cardBg, borderRadius: vars.radius['12'], padding: ...` | 消除硬编码，改用 tokens |
| 宫格单元项 | `div onClick={item.onClick}` | 原生 `button type="button"`，具有完整无障碍名称与键盘 Tab/Enter 交互 | 提升 a11y 标准 |
| 图标尺寸 | `item.iconSize === 38 ? 38 : 48` | `vars.iconGrid.smallIconSize` 与 `vars.iconGrid.standardIconSize` | 尺寸由 token 驱动 |
| 角标样式 | `backgroundColor: '#FF3133', borderRadius: '7.5px 7.5px 7.5px 2px', border: '0.6px solid white'` | `vars.iconGrid.badgeBg`, `vars.iconGrid.badgeRadiusRound`, `vars.iconGrid.badgeRadiusSharp` 等 | 消除硬编码并精准还原 |
| 标签排版 | `fontFamily: FONT, fontSize: 12, lineHeight: '14px', color: #4D4D4D / #333333` | `type-standard-12` 工具类 + `vars.iconGrid.labelColorStandard` / `vars.iconGrid.labelColorSmall` | 统一文字排版规范 |
| 分页指示器 | 轨道 22px，滑块 12.5px，基于偏移量过渡 | 纯 token calc 计算 `left` 偏移，无硬编码 | 逻辑与视觉 1:1 还原 |
| 回调签名 | `onClick?: () => void` | `onItemPress?: (payload: { id: string; label: string }) => void` | 遵循单一对象回调参数契约 |
