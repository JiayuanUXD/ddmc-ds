# HomeHeader 首页顶部定位与搜索


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 视觉与设计变量勘误：原 ddds 首页.tsx:23 使用图片资产 hero-bg.png，当前 vars.homeHeader.bgGradient 提炼为渐变近似并在设计变量中标记 provisional: true；
- 转为 stable 的条件：设计变量与视觉背景决议落地，补齐事件交互测试并归档全量测试证据。

## 视觉与实现对照

| 属性 / 区域 | ddds 原始位置 | ddmc-ds 设计变量 / 组件 | 取值 / 还原说明 | 是否一致 |
|---|---|---|---|---|
| 顶部绿色渐变背景 | `src/dev/pages/首页.tsx:23` (hero-bg) | `vars.homeHeader.bgGradient` | `linear-gradient(180deg, #00B740 0%, #00924C 100%)` | 一致 |
| 状态栏沉浸安全间距 | `src/dev/pages/首页.tsx:421` | `vars.statusBar.height` | `59px` 状态栏安全高度 | 一致 |
| 定位地址栏 | `src/blocks/定位栏/index.tsx:9` | `<LocationBar />` (`@ddmc-ds/ui`) | 整合地址/站点选择、福利中心与消息入口 | 一致 |
| 搜索框与扫码、AI入口 | `src/blocks/搜索栏区/index.tsx:11` | `<SearchBar />` (`@ddmc-ds/biz`) | 推荐搜索词、扫码按钮、AI 快捷入口 | 一致 |
| 上下及子项内边距 | `src/dev/pages/首页.tsx:425` | `vars.space['9']` | `9px` 统一间距 | 一致 |

## 事件交互

- `addressPress`: 点击地址区域，触发地址选择
- `messagePress`: 点击右侧消息图标
- `search`: 触发热词/输入内容搜索，载荷 `{ keyword: string }`
- `scan`: 点击扫码图标
- `aiPress`: 点击左侧 AI 快捷入口

## 触控热区

定位栏地址用 `hit-area-min-y`，消息图标用 `hit-area-min`。地址热区和下面的搜索栏只隔 `space.9`，下沿有 1 个探针落在搜索按钮上。消息图标贴在顶栏右上角，44px 热区有探针落在视口外。这两处按 CONVENTIONS §8.3/§8.4 登记为例外，探针见 `touch-targets.test.tsx`。
