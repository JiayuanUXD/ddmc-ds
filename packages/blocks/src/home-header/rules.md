# HomeHeader 首页顶部定位与搜索


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 视觉与设计变量勘误（接手 T8，复验收重要-8、§3 C2）：原来的绿色渐变 `home-header.bg-gradient`（#00B740→#00924C）没有出处，对照表却标「一致」。已删除该变量（阶段 4 新增、provisional、没有其它消费者），改为：头图（一张图片，首页传 `home/hero-bg.jpg`）与遮罩由 PrimaryTemplate `heroImage` 承接，HomeHeader 自身透明、最上方渲染浅色状态栏 `<StatusBar theme="light" />`，测试 `packages/blocks/test/browser/home-header.test.tsx:29`、`:40`；
- 示例：`home-header.demos.tsx` 外包一层深色占位背景（只在示例里），否则白色状态栏与定位文字看不见；
- 转为 stable 的条件：设计变量与视觉背景决议落地，补齐事件交互测试并归档全量测试证据。

## 什么时候用

首页最顶部的定位、搜索、消息和扫码入口，有上滑吸顶态（`scrolled`）。放在首页 `content` 的最前面。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 未传 `channelTabs` 时楼层不监听滚动，吸顶态只看 `scrolled`（默认 `false`）；传 `channelTabs` 时在 `primary` 滚动容器内向下滚动后会自动收起为上滑吸顶态并随搜索栏与频道页签一起吸顶
- 不传 `deliveryText` → 显示默认文案「可约09:30配送」；不传 `hotword` → 默认热词「有机鸡蛋」，点热词发 `search`（`{ keyword }`，值就是热词）
- 不想要 AI 入口 → `showAi` 默认 `true`，要写 `false`；`promptAction` 要有 `promptText` 才会出现
- `addressPress`、`messagePress`、`scan`、`aiPress`、`promptPress` 没有载荷

## 视觉与实现对照

| 属性 / 区域 | ddmc-ds 设计变量 / 组件 | 取值 / 还原说明 |
|---|---|---|
| 首页头图 | PrimaryTemplate `heroImage`（首页传 `home/hero-bg.jpg`）+ `primary-template.hero-height` | 290px，cover、center top，随内容滚动、在所有楼层之下 |
| 头图遮罩 | `primary-template.hero-mask` | `linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.12) 28%, rgba(0,0,0,0) 55%)` |
| 状态栏 | `<StatusBar theme="light" />`（`@ddmc-ds/ui`），HomeHeader 最上方 | 高 `status-bar.height` 59px，时间文字白色 |
| 定位地址栏 | `<LocationBar />` (`@ddmc-ds/biz`) + HomeHeaderActions | 地址/站点选择与福利中心、消息入口分开组合 |
| 搜索框与扫码、AI入口 | `<SearchBar />` (`@ddmc-ds/biz`) | 推荐搜索词、扫码按钮、AI 快捷入口 |
| 上滑吸顶态（`scrolled: true` 或带频道页签滚动收起） | Figma `AJikPirZmrpaP59L6Gqhnn 25699:12513`（首页-上滑后） | 左侧展示白底描边可约配送时效胶囊（含配送小车图形），右侧为绿边搜索框与品牌绿搜索按钮，下方支持可选深色提示条；传 `channelTabs` 时频道页签随搜索栏一起吸顶 |
| 亮底/深底模式与频道页签（`tone` + `channelTabs`） | Figma `AJikPirZmrpaP59L6Gqhnn 27209:31158`、`27209:31251`、`28009:33280` | 适配首页改版与各频道氛围背景：`tone: 'dark'` 时状态栏/定位/消息/页签为深色并配绿色弧形指示器，`tone: 'inverse'` 时为反白色并配白色弧形指示器；向下滚动时跟手连续过渡（定位栏滑入状态栏后淡出，AI 入口展开为配送时效胶囊并推动搜索框收缩、淡入品牌绿描边，背景过渡为 `bg-card`） |
| 上下及子项内边距 | `vars.space['9']` | `9px` 统一间距 |

## 事件交互

- `addressPress`: 点击地址区域，触发地址选择
- `messagePress`: 点击右侧消息图标
- `search`: 触发热词/输入内容搜索，载荷 `{ keyword: string }`
- `scan`: 点击扫码图标
- `aiPress`: 点击左侧 AI 快捷入口
- `promptPress`: 上滑吸顶态下点击底部提示条按钮
- `channelChange`: 点击非当前选中频道页签，载荷 `{ key: string, page: string }`

## 触控热区

定位栏地址用 `hit-area-min-y`，消息图标用 `hit-area-min`。地址热区和下面的搜索栏只隔 `space.9`，下沿有 1 个探针落在搜索按钮上。消息图标贴在顶栏右上角，44px 热区有探针落在视口外。这两处按 CONVENTIONS §8.3/§8.4 登记为例外，探针见 `touch-targets.test.tsx`。
