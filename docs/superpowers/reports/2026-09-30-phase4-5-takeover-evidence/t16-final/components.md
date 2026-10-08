# 组件清单与状态（干净检出 388aee8 的 dist-manifest/components.json、blocks.json）

由 `pnpm manifest`（g06）生成的清单逐条列出；「接手」一列：新增 = 接手期间新建，重做/改动 = 按 ddds/Figma 重做或改过实现与契约。接手期间删除：OrderTimeline（T13，Q8 取 A）。

## components.json（49 条）

| 层 | 契约 | 中文名 | 版本 | status | 接手 |
|---|---|---|---|---|---|
| biz | AddToCartBar | 加购栏 | 1.0.0 | draft | 重做/改动（T4 回调改名；整体评审 I-3：收藏 aria-pressed） |
| biz | CouponCard | 优惠券卡片 | 1.0.0 | draft |  |
| biz | DingdongFeatures | 叮咚特色 | 1.0.0 | draft |  |
| biz | DividerTitle | 分隔标题 | 1.0.0 | draft |  |
| biz | IconGrid | 金刚位 | 1.0.0 | draft |  |
| biz | IngredientBadge | 配料标识 | 1.0.0 | draft |  |
| biz | MemberBadge | 会员标识 | 1.0.0 | draft |  |
| biz | MindBelt | 心智腰封 | 1.0.0 | draft |  |
| biz | ModuleTitle | 模块标题 | 1.0.0 | draft |  |
| biz | Price | 价格 | 1.0.0 | draft |  |
| biz | ProductCard | 商品卡片 | 1.0.0 | draft |  |
| biz | ProductInfoList | 商品信息列表 | 1.0.0 | draft |  |
| biz | SearchBar | 搜索栏 | 1.0.0 | draft |  |
| biz | TodayFrenzy | 今日疯抢 | 1.0.0 | draft |  |
| ui | Badge | 徽标 | 1.0.0 | stable |  |
| ui | Button | 按钮 | 1.0.0 | draft |  |
| ui | CartButton | 购物车按钮 | 1.0.0 | stable |  |
| ui | Cell | 列表行 | 1.0.0 | draft |  |
| ui | Dialog | 弹窗 | 1.0.0 | stable |  |
| ui | FrenzyPriceTag | 疯抢价标签 | 1.0.0 | stable |  |
| ui | HomeIndicator | 横条 | 1.0.0 | draft |  |
| ui | Icon | 图标 | 1.0.0 | draft |  |
| ui | ImageViewer | 图片查看器 | 1.0.0 | draft |  |
| ui | InfiniteScroll | 无限滚动 | 1.0.0 | draft |  |
| ui | Input | 输入框 | 1.0.0 | stable |  |
| ui | Keyboard | 键盘 | 1.0.0 | stable |  |
| ui | LocationBar | 定位 | 1.0.0 | stable |  |
| ui | Menu | 菜单 | 1.0.0 | stable |  |
| ui | NavBar | 标题栏 | 1.0.0 | draft |  |
| ui | NoticeBar | 通知条 | 1.0.0 | stable |  |
| ui | Notification | 页内提示 | 1.0.0 | stable |  |
| ui | Pressable | 可按压容器 | 1.0.0 | draft |  |
| ui | PriceTextTag | 价格文字标签 | 1.0.0 | stable |  |
| ui | ProductImageTag | 商品图标签-单 | 1.0.0 | stable |  |
| ui | QuantityControl | 加减号 | 1.0.0 | stable |  |
| ui | SegmentedFilter | 分段筛选器 | 1.0.0 | stable |  |
| ui | SelectButton | 选择按钮 | 1.0.0 | stable |  |
| ui | Sheet | 半屏面板 | 1.0.0 | draft |  |
| ui | Squircle | 超椭圆 | 1.0.0 | draft |  |
| ui | StatusBar | 状态栏 | 1.0.0 | draft |  |
| ui | Stepper | 步进器 | 1.0.0 | stable |  |
| ui | Swiper | 轮播 | 1.0.0 | draft |  |
| ui | Switch | 开关 | 1.0.0 | stable |  |
| ui | TabBar | 底部导航 | 1.0.0 | stable |  |
| ui | Tabs | 选项卡 | 1.0.0 | stable |  |
| ui | Tag | 标签 | 1.0.0 | stable |  |
| ui | TextArea | 多行输入 | 1.0.0 | stable |  |
| ui | TitleTag | 标题前标签 | 1.0.0 | draft |  |
| ui | Toast | 轻提示 | 1.0.0 | draft |  |

## blocks.json（46 条）

| 层 | 契约 | 中文名 | 版本 | status | 接手 |
|---|---|---|---|---|---|
| block | AdSlot | 广告位 | 1.0.0 | draft | 新增（T13） |
| block | BottomActionBar | 底部加购栏 | 1.0.0 | draft |  |
| block | CartHeader | 购物车头部提示 | 1.0.0 | draft | 重做/改动（T7/T8、整修 A） |
| block | CartItemGroup | 购物车商品分组 | 1.0.0 | draft | 重做/改动（T7、整修 A） |
| block | CartSettleBar | 购物车结算底栏 | 1.0.0 | draft | 重做/改动（T7、整修 A（T16 空态全选）） |
| block | CategoryHeader | 分类页头部 | 1.0.0 | draft | 重做/改动（整修 A） |
| block | CategoryView | 分类主视图 | 1.0.0 | draft | 重做/改动（整修 A（T16 补阴影、aria-pressed、空态标记）） |
| block | CheckoutAddressDelivery | 提单收货地址 | 2.0.0 | draft | 重做/改动（T12） |
| block | CheckoutMemberCard | 提单绿卡会员 | 1.0.0 | draft | 新增（T12） |
| block | CheckoutPayBar | 提单支付栏 | 2.0.0 | draft |  |
| block | CheckoutPriceDetail | 提单价格明细 | 1.0.0 | draft | 新增（T12） |
| block | CouponList | 优惠券列表区 | 1.0.0 | draft |  |
| block | Faq | 常见问题 | 1.0.0 | draft |  |
| block | HomeBanner | 首页横幅广告 | 1.0.0 | draft |  |
| block | HomeFeatures | 首页叮咚特色楼层 | 1.0.0 | draft |  |
| block | HomeHeader | 首页顶部定位与搜索 | 1.0.0 | draft | 重做/改动（T8） |
| block | HomeIconGrid | 首页金刚位楼层 | 1.0.0 | draft |  |
| block | HomeTodayFrenzy | 首页今日疯抢楼层 | 1.0.0 | draft |  |
| block | IngredientNutrition | 配料营养 | 1.0.0 | draft |  |
| block | OrderActionBar | 订单详情操作栏 | 2.0.0 | draft | 重做/改动（T11） |
| block | OrderInfoRows | 订单信息行 | 1.0.0 | draft | 新增（T13） |
| block | OrderItem | 订单商品项 | 2.0.0 | draft | 重做/改动（T11） |
| block | OrderItemCorridor | 提单页商品泳道 | 2.0.0 | draft | 重做/改动（T11（T16 改为可横向滑动）） |
| block | OrderRewardEntry | 订单奖励入口 | 1.0.0 | draft | 新增（T13） |
| block | OrderRiderPanel | 小哥面板 | 1.0.0 | draft | 新增（T13） |
| block | OrderStatusHeader | 订单状态行 | 1.0.0 | draft | 新增（T13） |
| block | PageNotice | 页面通知条 | 1.0.0 | draft | 新增（T12） |
| block | PriceEstimate | 预估价明细 | 1.0.0 | draft |  |
| block | PrimaryTemplate | 一级页 | 1.0.0 | draft | 重做/改动（整体评审 I-1：tabChange 载荷加 page） |
| block | ProductGallery | 商品主图区 | 1.0.0 | draft |  |
| block | ProductSummary | 首屏信息区 | 1.0.0 | draft |  |
| block | ProductWaterfall | 双列商品瀑布流 | 1.0.0 | draft |  |
| block | ProfileAdRow | 广告位 | 1.0.0 | draft | 新增（T9） |
| block | ProfileBenefitBar | 权益栏 | 1.0.0 | draft | 新增（T9） |
| block | ProfileHeader | 个人中心头部 | 2.0.0 | draft | 重做/改动（T9） |
| block | ProfileOrderBelt | 订单栏 | 2.0.0 | draft | 重做/改动（T9） |
| block | ProfileServiceGrid | 服务栏 | 2.0.0 | draft | 重做/改动（T9） |
| block | PromoActivities | 优惠活动 | 1.0.0 | draft |  |
| block | PromoBar | 促销栏 | 1.0.0 | draft |  |
| block | QualityTraceability | 品控溯源 | 1.0.0 | draft |  |
| block | ReviewArea | 评价区 | 1.0.0 | draft |  |
| block | RichTextDetail | 图文详情 | 1.0.0 | draft |  |
| block | SecondaryTemplate | 二级页 | 1.0.0 | draft |  |
| block | ServiceBar | 服务栏 | 1.0.0 | draft |  |
| block | SheetTemplate | 半屏面板 | 1.0.0 | draft |  |
| block | SoulRecipe | 灵魂菜谱 | 1.0.0 | draft |  |

汇总：biz draft 14、block draft 46、ui draft 14、ui stable 21
