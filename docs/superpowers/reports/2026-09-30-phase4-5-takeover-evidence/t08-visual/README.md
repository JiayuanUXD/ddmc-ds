# 接手 T8 证据：视觉回归与首页头部（今日疯抢划线价、首页头图与状态栏）

T8 先做了 T7 评审遗留的 Minor 1、2（单独提交 `68058a2`），再做本任务（`1e15994`）：今日疯抢划线价恢复 ddds #C0C0C0；PrimaryTemplate 新增 `heroImage`，首页按 ddds 渲染 hero-bg 头图与黑色渐变遮罩；HomeHeader 自带浅色状态栏、自身透明；删除编造的 `home-header.bg-gradient`；新登记 `primary-template` 组并建立设计变量出处格式测试。

## 文件

- `followups-red-page.log` / `followups-red-blocks.log` / `followups-red-prompt.log`：T7 遗留小项的 RED（购物车头部差额 2 条、商详「去使用」2 条、载荷表 7 条、提示词超限与组件清单压缩 3 条）。
- `followups-green-page.log` / `followups-green-blocks.log` / `followups-green-prompt.log` / `followups-all-tests.log`：对应 GREEN 与工作树全量测试。
- `prompt-size-after-followups.log`：启用压缩第 ③ 步前 80,036 字（超出 80,000，见 `followups-red-prompt.log`），启用后 68,032 字。
- `red-t8.log` / `green-t8.log`：计划 Step 2 的三条命令（今日疯抢 1 条、首页头部 6 条、出处格式 1 条失败 → 全部通过）。
- `mutation-provenance.log`：变异验证——把 `primary-template.hero-height` 描述改成「来自 ddds 首页」（没有 src/…:行）后出处测试失败；已恢复并重新构建。
- `prompt-size-after-t8.log`：T8 改完 rules.md 与契约后仍是 68,032 字。
- `baselines.md`：截图基准变化（第 1 个提交新增 1 张，第 2 个提交更新 4 张）。
- `export.log`：g8 全部导出（首页 home.html 2203 KB / 2253 KB，未超预算，没有改 `apps/export/scripts/images.ts`）。
- `gates/`：干净检出 `1e15994` 上的 P1 门禁原始输出（含 `exit=`）与 `summary.md`；`commit.txt` 是被验证的提交号。

## 出处（ddds 只读核对）

| 取值 | ddds 文件:行 | 本仓库 |
|---|---|---|
| 划线原价颜色 #C0C0C0 | `src/components/今日疯抢/今日疯抢.tsx:160` | `today-frenzy.original-price-text`（原 rules.md 写的「#808080（:133）」不实：:133 不是划线价，#808080 在 :122、:234） |
| 头图 hero-bg.png | `src/dev/pages/首页.tsx:23`（import）、`:411-414`（img） | `content/assets/home/hero-bg.png`（`cmp` 与 ddds 逐字节相同），page.json `template.props.heroImage` |
| 头图高 290 | `src/dev/pages/首页.tsx:412`（`height: 290`；遮罩 `:415` 同为 290） | `primary-template.hero-height` 290px |
| 遮罩渐变 | `src/dev/pages/首页.tsx:416` | `primary-template.hero-mask` |
| 浅色状态栏 | `src/dev/pages/首页.tsx:420-421`；状态栏组件高 59、浅色 #ffffff（`src/components/状态栏/状态栏.tsx:44`、`:49`） | HomeHeader 内 `<StatusBar theme="light" />` |
| 购物车免配送费门槛 39 元 | 无：ddds 购物车页只有「满49元享最低7.5折换购，还差49元」`src/dev/pages/购物车.tsx:406` 与「配送费¥0」`:530` | `content/mocks/cart.json` 的 `freeShippingThreshold: 39` 是示例值（cart-header/rules.md 写明） |

## 删除的变量

- `home-header.bg-gradient`（阶段 4 新增、provisional，删除前唯一消费者是 HomeHeader；整组只有这一个变量，删除 `packages/tokens/src/component/home-header.json`）。同时删掉 `census/proxy/config.json` 里指向已删组的「定位栏 → home-header」映射（figma 覆盖率测试守卫），覆盖率不变（99.5%，1810/1819）。

## 干净检出门禁结果（`1e15994`，`gates/summary.md`，`../scripts/p1-gates.sh` 按 P2 在 scratchpad 的 bundle 克隆上跑，克隆已删除）

g0–g9 exit 0；g3 全部通过（tokens 136、governance 95、token-lint 124、ui 1642、figma 379、biz 372、blocks 890、structure 1262、page 382、export 75、docs 1076，共 6433 条）；g4 497 个文件；g5 7 页；g8 最大 home 2203 KB（cart 850、category 1529、checkout 792、order-detail 804、product-detail 970、profile 670，预算 2253 KB）；g10 没有「内容已经漂移」「尚未写入阶段」提示，与 T7（`bb1fcfd`）相比只有克隆路径与阶段 1 `tokens.provisional` 摘要里的暂定变量数 747→748 不同（删 1 个、增 2 个）；g11 99.5%（1810/1819）；g12 只有时间戳文件、还原后为空；g12b 没有失败截图。
