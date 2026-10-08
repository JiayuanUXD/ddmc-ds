# HomeHeader 首页顶部定位与搜索


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 视觉与设计变量勘误（接手 T8，复验收重要-8、§3 C2）：原来的绿色渐变 `home-header.bg-gradient`（#00B740→#00924C）没有出处——ddds `src/dev/pages/首页.tsx:23` 是 `import heroBg from './首页/assets/hero-bg.png'`（一张图片），ddds 全仓库搜不到 #00924C；对照表却标「一致」。已删除该变量（阶段 4 新增、provisional、没有其它消费者），按 ddds 改为：头图与遮罩由 PrimaryTemplate `heroImage` 承接，HomeHeader 自身透明、最上方渲染浅色状态栏 `<StatusBar theme="light" />`（`:420-421`），测试 `packages/blocks/test/browser/home-header.test.tsx:29`、`:40`；
- 示例：`home-header.demos.tsx` 外包一层深色占位背景（只在示例里），否则白色状态栏与定位文字看不见；
- 转为 stable 的条件：设计变量与视觉背景决议落地，补齐事件交互测试并归档全量测试证据。

## 视觉与实现对照

| 属性 / 区域 | ddds 原始位置 | ddmc-ds 设计变量 / 组件 | 取值 / 还原说明 | 是否一致 |
|---|---|---|---|---|
| 首页头图 | `src/dev/pages/首页.tsx:23,411-414`（`hero-bg.png`，`height: 290`、`objectFit: 'cover'`、`objectPosition: 'center top'`） | PrimaryTemplate `heroImage`（首页传 `home/hero-bg.png`）+ `primary-template.hero-height` | 290px，cover、center top，随内容滚动、在所有楼层之下 | 一致（图片与 ddds 逐字节相同） |
| 头图遮罩 | `src/dev/pages/首页.tsx:416` | `primary-template.hero-mask` | `linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.12) 28%, rgba(0,0,0,0) 55%)` | 一致 |
| 状态栏 | `src/dev/pages/首页.tsx:420-421`（`<状态栏 />`，白色图标，随内容滚动） | `<StatusBar theme="light" />`（`@ddmc-ds/ui`），HomeHeader 最上方 | 高 `status-bar.height` 59px，时间文字白色 | 一致 |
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
