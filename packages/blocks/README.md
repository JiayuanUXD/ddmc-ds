# @ddmc-ds/blocks

DDMC 设计系统的楼层与骨架包：97 个楼层与 5 个骨架（`search`、`primary`、`secondary`、`sheet`、
`dialog`）。完整清单以 `src/contracts.ts` 为准，下文按批次说明各批新增的楼层。两个入口：

- `@ddmc-ds/blocks`（`src/index.ts`）：主入口，导出 `defineBlock`/`defineTemplate`、`blocks`、
  `templates`、契约（`contracts`，与 node 安全入口是同一份）与示例（`demos`）。本包自身不依赖
  antd-mobile，但楼层渲染经由 `@ddmc-ds/ui`（`Icon`/`Pressable` 等）与 `@ddmc-ds/biz`
  （`AddToCartBar`）间接引入它，浏览器/Vite 环境用这个入口。
- `@ddmc-ds/blocks/contracts`（`src/contracts.ts`）：不依赖 antd-mobile/CSS 的 node 安全入口，只导出
  楼层与骨架的契约（`blockContracts`、`templateContracts`、`contracts`）与 `src/define.ts` 的节点安全
  辅助函数/类型（`defineBlock`、`defineTemplate`、`defineBlockContract`、`defineTemplateContract`、
  `BlockContext` 等）。纯 node/tsx 脚本（清单生成脚本 `pnpm manifest`、页面校验器 `pnpm check:pages`
  等）必须用这个入口而不是主入口，原理见 `packages/ui/README.md`。

## 契约与渲染分离（`src/define.ts`）

`src/define.ts` 是本包"接口 C"的节点安全实现：只导入 `react`（仅用 `createElement`，不含 JSX 语法，
文件保持 `.ts` 后缀）、`zod` 类型与 `@ddmc-ds/ui/contracts`。每个楼层/骨架目录固定两个文件：

- `<name>.contract.ts`：导出 `BlockDef`/`TemplateDef` 去掉 `render` 之后的定义数据（`name`/`label`/
  `version`/`summary`/`props`/`slots`/`events`/`variants` 等）。这份数据不含任何图片/组件导入，
  node 安全。
- `index.tsx`：导入上面的定义数据 + 实际的 `render`（会用到 `@ddmc-ds/ui`/`@ddmc-ds/biz` 主入口，
  间接依赖 antd-mobile），调用 `defineBlock`/`defineTemplate` 组出完整楼层/骨架，并导出 `demos`。

`src/contracts.ts` 对每个楼层/骨架只导入它的 `<name>.contract.ts`（不导入 `index.tsx`），用
`defineBlockContract`/`defineTemplateContract`（同样定义在 `define.ts`，只做"生成契约"、不含
`render`）算出 `BlockContract`/`TemplateContract`。定义数据只写一份，`defineContract` 的校验/生成
在两个入口里各跑一次，属于预期的重复计算，不是重复维护数据。

`Block`/`Template` 的 `render` 用方法简写语法声明（`render(props, ctx): ReactNode`，不是
`render: (props, ctx) => ReactNode`）：TypeScript 只对属性形式的函数类型按参数逆变检查，方法简写
按历史惯例走双变检查。这样 `index.ts` 的 `blocks`/`templates`（一堆具体 props 形状互不相同的楼层/
骨架）才能直接标注成 `Record<string, Block<any>>`/`Record<string, Template<any>>`，供
`@ddmc-ds/page` 的 `Registry` 直接消费，不需要逐项转换（阶段方案 fix round 1 #3）。

## 头部共用零件（`src/header-parts.tsx`）

十几个 `*Header`、聊天栏、商品流楼层都有同一个「44×44 点击区里放一个 24 图标」的按钮（返回、购物车、搜索、分享……）。
`HeaderIconButton` 把它收成一处：传无障碍名称、图标名和回调，没有回调时自动渲染成不可交互的元素（P1-R11）。
它渲染出的 DOM 与原来各楼层手写的逐字一致（类名、样式、无障碍名称都不变），不是对外组件，不进契约和 SDK 目录。
新楼层里要放这种按钮，直接用它，不要再手写。把头部整体换成 ui 的 `NavBar` 会让图标位移几个像素，要设计负责人决定，见优化清单 2.1。

## 规则：楼层里的每个交互元素都要接一个声明过的事件（P1-R11 规则 b，任务 9 fix round 1 #2）

楼层渲染的组件（`Tag`/`Button`/`CouponCard` 等）如果带可选的点击回调，楼层必须把它接到自己契约里
`events` 声明过的某个事件上，让页面配置总有一个真实动作可以绑定——不能留一个"组件支持点击，但楼层
自己不接线"的半成品交互（页面配置根本没有事件名可以挂，等于这个点击目标从页面作者的角度看不存在，
却仍然是一个可聚焦、鼠标点得到的控件）。反面例子与修复：`CouponList` 一开始只接了 `claim`（按钮）
没接 `scope` 行的 `onScopePress`，导致 `CouponCard` 把"使用范围"行渲染成一个按下去没反应的按钮；
修复后补了 `scopePress` 事件，见 `src/coupon-list/rules.md`。

**接线用 `ctx.handler(event)`，不是无条件的 `() => ctx.emit(event)`**（final-fix D4，P1-R11 规则 a
延伸到楼层自己接线的方式）：`BlockContext` 除了 `emit`（触发事件）还有
`handler: (event: string) => ((payload?: unknown) => void) | undefined`——只有当前页面配置真的给
这个事件绑定了动作（`on[event]` 非空）才返回一个回调，否则返回 `undefined`。楼层拿到的应该是这个
"可能不存在"的回调，再交给 `OptionalPressable`/`Button` 这类"回调缺席时渲染不可交互元素"的组件：

```tsx
const claim = ctx.handler('claim')
// 需要携带载荷时按 claim && (() => claim(payload)) 包一层；不需要载荷时 claim && (() => claim())
<CouponCard onButtonPress={claim && (() => claim({ couponId: id }))} ... />
```

此前的写法（`onButtonPress={() => ctx.emit('claim', { couponId: id })}`）无条件传一个真回调，
`CouponCard`/`OptionalPressable` 因此总是渲染成一个原生 `<button>`——哪怕页面完全没有绑定 `claim`，
点击也确实什么都不会发生，正是 P1-R11 要挡的"看起来能点、其实是空操作"的假控件。`demoBlockContext`
（`define.ts`）对任何事件名都返回一个转发到 `emit` 的回调，示例场景没有"页面绑定了哪些事件"这个
概念，应该让每个控件都保持可交互；第二个参数可传 `vi.fn()`，交互测试断言"点击后 emit 被调用成
什么样"时用。

**骨架**也一样：`TemplateDef` 有可选的 `events` 字段，`ctx.emit`/`ctx.handler` 由页面渲染器注入，事件名同样按契约推导类型。
目前声明了事件的骨架只有两个：`primary`（`tabChange`）和 `secondary`（`back`、`cart`、`share`、`service`）；
`search`、`sheet`、`dialog` 没有声明事件。骨架自己内置的交互元素，如果页面配置没有给对应事件绑定动作
（`ctx.handler?.('back')` 返回 `undefined`），按 ui 组件的规则 (a) 处理成不可交互（不传对应回调，
`secondary` 的标题栏返回、购物车、分享按钮就是这样），而不是自己在骨架里造一个写死的副作用（比如直接调
`window.history.back()`）冒充"这是一个真的接了线的按钮"。规则 (a) 的写法与判断依据见
`packages/ui/src/pressable/rules.md`。

### 疯抢频道（2026-11-12，draft）

| 楼层 | 组合 |
| --- | --- |
| FrenzyFlashSale | 限时抢特价标题、受控倒计时、可选活动横幅、横滑秒杀卡 |
| FrenzyMindPrice | 省心价标题、营销标签、横滑普通价/会员价商品卡 |

复用业务组件 FrenzySectionTitle、FrenzyProductCard（`FrenzyCategoryTabs` 为 `frenzy-deal-list` 内部零件）。新版频道楼层不替换首页 HomeTodayFrenzy。
CartExchange：购物车全场换购业务楼层，候选横滑、未达加购、达标勾选及数量上限；draft，来源与限制见同目录rules.md。

CartItemGroup 的 activity 配置现覆盖满减、满折、返券、满赠、M元N件、组合随心配与第N件活动，沿用业务楼层分类；换购继续使用CartExchange。预设状态及源稿差异见cart-item-group/rules.md。

## 购物车2026新版同步

CartHeader复用导航公开属性，CartItemGroup接入基础空态和通用推荐，CartExchange补新版泳道示例，CartSettleBar包含新源十九种费用状态与五种提示条。页面保留穷举/空态，并补充我常买样式1/样式2切换。

## 全链路页面第 1 批新增楼层（draft）

- 消息中心：`MessageCenterHeader`、`MessageList`
- 选择收货地址：`AddressHeader`、`AddressSectionList`
- 订单列表：`OrderListHeader`、`OrderCardList`

## 全链路页面第 2 批新增楼层（draft）

- 支付成功：`PaySuccessHeader`、`PaySuccessBenefits`
- 我的优惠券：`CouponCenterHeader`、`CouponCenterList`、`CouponCenterFooter`
- 商品评价：`ReviewFilterHeader`、`ReviewFeedList`
- 联系客服：`ServiceCenterHeader`、`ServiceCenterBody`、`ServiceCenterFooter`

## 全链路页面第 3 批新增楼层（draft）

- 绿卡会员：`GreenCardHeader`、`GreenCardBenefits`、`GreenCardTabBar`
- 品质之爱：`QualityChannelHeader`、`QualityChannelFeed`
- AI 饮食管家：`AiButlerChat`、`AiButlerInputBar`
- 今日疯抢：`FrenzyHeroHeader`、`FrenzyDealList`
- 新品时令：`NewArrivalsHeader`
- 满减凑单会场：`PromoGatherHeader`、`PromoGatherFooter`

## 全链路页面第 4 批新增骨架与楼层（draft）

- 居中弹窗骨架：`DialogTemplate`（`dialog`）
- 首页状态与弹窗：`HomeHeader`（含上滑吸顶态）、`HomeModalCard`
- 分类浮层与搭配：`CategoryAllPanel`、`CategoryL3Expanded`、`RecommendMatchGrid`
- 商详多态与浮层：`SkuSelectPanel`、`ProductComboSection`、`MiniProductFeed`
- 购物车与提单浮层：`CartAmountDetail`、`CartGatherPanel`、`AddressSelectSheet`、`DeliveryTimeSheet`、`OrderRemarkSheet`、`CheckoutItemsSheet`
- 订单详情与我的多态：`OrderAppendCard`、`OrderMapBanner`、`ProfileMemberHeader`

CartFrequentPurchase：购物车我常买楼层，list筛选列表/grouped分组推荐，复用通用商卡与推荐，draft；触发条件由外部算法提供，当前在购物车状态区手动切换。
## 叮咚超市页新增楼层（draft）

- `SupermarketHeader`（吸顶页头与两级分类）、`SupermarketHero`（氛围图与小商卡联动轮播）、`SupermarketCategories`、`SupermarketFeed`、`SupermarketFloating`

## 搜索2026新增草稿

| 注册名 | 用途 | 状态 |
|---|---|---|
| `SearchHeader` | 搜索输入、类别、排序、快筛与活动入口 | draft |
| `SearchContent` | 发现、联想、结果、混排和异常状态 | draft |
| `search` / `SearchTemplate` | 44px状态栏、固定头部、独立内容滚动、系统横条 | draft |

页面配置：`content/pages/search/page.json`。组合现有搜索、页签、商品、榜单和促销组件；支持搜索发现/联想、单双列、混排、少结果、无结果、胶囊词和拼音纠错。交互使用本地模拟数据。

## 支付结果页

`PaymentResultContent`（draft）组合已有支付业务组件与通用猜你喜欢，使用二级页骨架。页面配置 `content/pages/payment-result/page.json` 默认普通用户，可通过页面状态切换为会员用户；积分、会员权益和翻牌券为审查示例数据。专题和入群复用原切图，不另行压缩。配置与交互限制见 `src/payment-result-content/rules.md`。

## 商品详情默认态

ProductQualityDetail（draft）呈现设计师提供的「有品质之爱」默认稿，页面状态为 quality，复用二级页骨架、加购栏与既有浮层。图层与交互限制见 src/product-quality-detail/rules.md。
