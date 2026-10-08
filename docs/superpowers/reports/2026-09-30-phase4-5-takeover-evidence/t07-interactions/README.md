# 接手 T7 证据：购物车、分类页、商详的真交互与分类页滚动

T7 先做了 T6 复审遗留的三个小项（单独提交），再做本任务：购物车数量、勾选、全选、清空失效改为页面变量受控，结算栏按整数分实时计算；勾选改多选语义（`SelectButtonOption selectionMode="multiple"`）；分类页一级分类由页面变量驱动，CategoryView 用 `fillHeight` 在一级页骨架里独立滚动；商详领券后按钮变「去使用」；删除三页只弹 toast 的绑定；购物车商品标题与图片对上。

## 文件

- `red-t6-leftovers.log` / `green-t6-leftovers.log`：T6 遗留小项（摘要兜底跳过表格、无 `sk-` 前缀密钥脱敏、`.env.local` 无法解析）的 RED/GREEN。RED 里首页楼层名单误写了 `DingdongFeatures`（契约名是 `HomeFeatures`），该用例在名单第一项 HomeHeader 处就已按预期失败；GREEN 用的是改正后的名单。
- `mutation-t6-minor3.log`：变异验证——注释掉 `safeErrorMessage` 里「按真实密钥值替换」那一层，新加的两条用例失败（日志里出现的密钥是测试夹具里的假值）。
- `prompt-size-after-t6-leftovers.log`：系统提示词 79036 → 77544 字（兜底不再取对照表表头）。
- `red-t7.log` / `green-t7.log`：T7 的 RED/GREEN（计划 Step 2 的四条命令，外加商详领券的真实页面用例 `product-detail-coupons.test.tsx`）。
- `prompt-size-after-t7.log`：T7 改完契约与 rules.md 后系统提示词 79173 / 80000 字（余量 827，未触发压缩）。
- `baselines.md`：截图基准变化（只新增 1 张）。
- `gates/`：干净检出上的 P1 门禁原始输出（含 `exit=`），`commit.txt` 是被验证的提交号。

## 购物车图文对应（content/mocks/cart.json；资产与 ddds 逐字节相同，`cmp` 核对）

| 图片（content/assets/cart/） | ddds 文件:行（图） | ddds 旁边的文字（文件:行） | 本仓库标题 / 价格 |
|---|---|---|---|
| `product-yuanqi.png`（元气森林乳酸菌味苏打气泡水瓶） | `src/dev/pages/购物车.tsx:177`（`CartItem`） | 标题「元气森林气泡水乳酸菌味 1瓶」`:184`；售价 ¥8.9 `:192`；划线 ￥12.8 `:194` | c1「元气森林气泡水乳酸菌味 1瓶」，售价 8.90，划线 12.80 |
| `product-haoxian.png`（海鲜捞汁瓶 + 一碗海鲜） | `src/dev/pages/购物车.tsx:129`（`换购卡`） | 「海鲜捞汁（升级版本）500ml」`:146`；¥19.9 `:150`；￥20.89 `:151` | c2「海鲜捞汁（升级版本）500ml」，售价 19.90，划线 20.89 |
| `product-expired.png`（红洋葱） | `src/dev/pages/购物车.tsx:244`、`:297`（失效商品行） | `:297` 旁的标题是「元气森林气泡水乳酸菌味 1瓶」`:315`——与图片内容不符（ddds 自身图文不符）；失效标签「补货中」`:254`、`:309`；价格 ¥8.9 `:319` | e1 按图片内容写中性名称「红洋葱」（不编品牌），失效原因「补货中」，价格 8.90（取 `:319`，失效商品行不显示价格） |
| `product-xiaocong.png`（小葱） | `src/dev/pages/购物车.tsx:217`（赠品行） | 「小葱20g(送葱规则请查看详情)」`:230` | 本任务的 mock 没有用到这张图（CartItemGroup 没有赠品行） |

原 mock 的「崇明生态草莓 500g 精装盒」配的是元气森林图片、「日日鲜冷藏鲜牛奶 950ml」配的是海鲜捞汁图片、「鲜活小龙虾 1kg 尝鲜装」配的是红洋葱图片（复验收 C3 的图文不符），利益标签「直降¥8.1」与规格在 ddds 里查不到，已删除。

## 购物车算式（真实页面测试 `packages/page/test/browser/cart-page.test.tsx` 断言写死的结果）

合计 = Σ 已选售价 × 数量；已减 = Σ 已选且有划线价的 (划线价 − 售价) × 数量；件数 = Σ 已选数量；TabBar 角标 = Σ 全部商品数量。
- 默认（c1 × 2、c2 × 1，都已选）：合计 8.90×2 + 19.90 = 37.70；已减 3.90×2 + 0.99 = 8.79；件数 3；角标 3。
- c1 加一：合计 46.60；已减 12.69；件数 4；角标 4。
- 取消 c2：合计 17.80；已减 7.80；件数 2。

## 干净检出门禁结果（`bb1fcfd`，`gates/summary.md`，`../scripts/p1-gates.sh` 按 P2 在 scratchpad 的 bundle 克隆上跑，克隆已删除）

g0–g9 exit 0；g3 全部通过（tokens 133、governance 95、token-lint 124、ui 1642、figma 379、biz 372、blocks 869、structure 1262、page 378、export 75、docs 1075，共 6404 条）；g4 497 个文件；g5 7 页；g8 最大 home 2131 KB、cart 847 KB、category 1527 KB、product-detail 970 KB（预算 2253 KB）；g10 没有「内容已经漂移」「尚未写入阶段」提示，各阶段输出与 T6（`862d86e`）逐行相同（阶段 0–3 有待确认项退出 1，阶段 4、5 退出 0）；g11 99.5%（1810/1819）；g12 只有时间戳文件、还原后为空；g12b 没有失败截图。
