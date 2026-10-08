# 接手 T13 证据：订单详情页按帧补齐（Figma AJikPirZmrpaP59L6Gqhnn 25708:175995）

本目录存放接手 T13 的 TDD 日志、截图基准说明与 P1 门禁输出。取数依据是 T10 的 `../t10-figma/inventory.md`（§1.2 模块表、§2.1 订单操作、§2.4 小哥面板等），每个取值在代码注释、组件值描述与测试用例名里写了节点 id。

## 模块对照（帧 → 楼层）

| 帧里的模块 | 节点 | 楼层 / 组件 | 说明 |
|---|---|---|---|
| Top Navigation | `25708:176036`（状态栏 `25708:176037`、标题栏 `25708:176038`） | SecondaryTemplate `header: standard` + ui NavBar `showService` | 标题用页面标题「订单详情」（帧里「标题」`25708:176042` 是 op=0 占位）；右侧 Headphones 24（`25708:176044`）；红包 `25708:176045` 未做（见治理项 Q7 detail） |
| 状态行 | `25708:175997` | 新楼层 OrderStatusHeader | 「配送中」20/24/500；「详细信息 >」→ 履约轨迹占位浮层 |
| 通知条 | `25708:176002`（组件 `10079:54927`） | PageNotice + ui NoticeBar 新类型 `white-button` | 关闭在左；「去开启」没有去向，不绑定 |
| 订单操作 | `25708:176003`（组件 `10204:23480`） | OrderActionBar（T11） | 默认配送中；命名状态 pendingPayment 换成母版默认 |
| 小哥面板 | `25708:176004`（组件 `10204:53878`） | 新楼层 OrderRiderPanel | 防疫头部与检测标签帧里隐藏，保留为可选参数（Q9 取 B） |
| 预约时间/收货地址 | `25708:176005` | 新楼层 OrderInfoRows | 纯展示 |
| 鱼塘 | `25708:176008` | 新楼层 OrderRewardEntry | 没有去向，不绑定 |
| 广告位 | `25708:176020`（组件 `10079:53892`） | 新楼层 AdSlot | 占位图；没有去向，不绑定 |
| 商品信息 | `25708:176021` | OrderItem（T11） | 6 张卡片 + 「还有1种商品」+ 5 行费用 |

## 切图（逐字节从 `../t10-figma/images/` 搬运）

| 楼层资产 | T10 切图 | 节点 |
|---|---|---|
| `packages/blocks/src/order-rider-panel/assets/rider-avatar.png` | `I25708-176004-10204-53724.png` | 骑手默认头像（组件 `2922:18848`） |
| `…/order-rider-panel/assets/contact-chat.png` | `I25708-176004-10204-53729.png` | 在线联系（组件 `2922:18933`） |
| `…/order-rider-panel/assets/contact-phone.png` | `I25708-176004-10204-53734.png` | 电话联系（组件 `2922:18949`） |
| `…/order-rider-panel/assets/safety-badge.png` | `I25708-176004-10204-53707.png` | 安心配送（母版头部，帧里隐藏，只在传 safetyNote 时用） |
| `packages/blocks/src/order-reward-entry/assets/fish-pond.png` | `25708-176010.png` | 鱼塘图标组 |
| `packages/blocks/src/ad-slot/assets/placeholder.png` | `25708-176020.png` | 广告位整块（占位） |

## 图文对应（页面 mock 的商品图，都是已入库的资产，本任务没有新增 content/assets）

| 图 | 来源（PROVENANCE.json） | mock 里的标题 |
|---|---|---|
| `cart/product-yuanqi.png` | ddds `src/dev/pages/购物车.tsx:177`（元气森林） | 元气森林气泡水乳酸菌味 480ml |
| `cart/product-xiaocong.png` | ddds `src/dev/pages/购物车.tsx:217`（小葱） | 崇明小葱 200g 现摘；崇明小葱 500g 称重装 |
| `cart/product-expired.png` | ddds `src/dev/pages/购物车.tsx:244`（洋葱，图是紫皮洋葱） | 新鲜紫皮洋葱 500g |
| `cart/product-haoxian.png` | ddds `src/dev/pages/购物车.tsx:129`（海鲜捞汁） | 海鲜捞汁（升级版本）500ml（赠品） |
| `checkout/product-yuanqi-qipaoshui.png` | Figma `I25720:188929;4470:134375;2760:5088`（元气森林气泡水） | 元气森林气泡水白桃味 480ml |

帧里 6 张商品卡片的标题都是「恒都原切谷饲牛肉块 300g」、图都是同一张气泡水占位图，图文本来就不对应，所以 mock 换成上面这些图文对应的商品；卡片的结构按帧（第 2、3 张有「处理方式」，第 3 张有小贴士，第 4 张是赠品，第 6 张有标签行与称重退差价提示）。小贴士文案「夏天的榴莲放多久才可以拿出来?」照帧原文。

## mock 的数字（按整数分算，页面测试会查）

- 时间：状态标题「尽快送达（预计16:30前）」（帧原文）；预约时间改为「11月28日 16:00-16:30」（帧里是 10:30-11:00，与 16:30 对不上）。
- 金额：可见 6 件 590 + 390 + 290 + 0（赠品）+ 590 + 800（4.00 × 2）= 2660 分；折叠的第 7 种商品 1990 分（帧里没有展开态设计，只计入商品金额）；商品金额 4650 + 配送费 500 + 包装费 500 − 优惠券 2000 = 实付 3650 分。第 6 件：单价 5.00 × 2 = 10.00，称重退差价退 2.00，实付 4.00/份。

## 文件

- `tdd/red-*.log`：实现之前的失败运行（基于 `a4b3e1b` 加上本任务新写/改的测试）；`tdd/green-*.log`：实现之后同样命令的通过运行。
- `baselines.md`：截图基准的新增与删除，逐张写原因。
- `gates/`：干净检出上的 P1 门禁原始输出（每条带 `exit=` 行）与 `commit.txt`。
