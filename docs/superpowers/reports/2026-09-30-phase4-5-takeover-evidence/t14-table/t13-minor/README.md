# T14 先做的 T13 遗留小项（`task-T13-review.md` Minor 2–6）

主会话 T14 补充说明附录要求先做、单独提交。两条新断言针对的是已经正确的实现，所以「RED」用临时变异证明断言能抓到错误：改一处实现 → 跑新断言失败 → 恢复实现（`git diff` 为空）→ 再跑通过。变异只在工作区里做过，没有提交。

| 小项 | 改动 | 证据 |
|---|---|---|
| 1（Minor-2）加购物车只验了配置 | `packages/page/test/browser/order-detail-page.test.tsx`「加购物车」用例：把页面真实绑定交给 `runActions`，从 `page.json` 声明的初值 0 出发断言 `cartCount` 0 → 1 → 2，`error` 为空 | RED：`red-cartcount.log`（`increment` 临时加 `by: 0`，`expected +0 to be 1`）；GREEN：`green-order-detail-page.log` |
| 2（Minor-3）洋葱下挂榴莲小贴士 | `content/mocks/order-detail.json` od3 的 `tip` 改为中性的「洋葱怎么存放不容易发芽?」（楼层示例与契约里仍是帧原文，不动） | 页面测试与 `pnpm check:pages` 通过 |
| 3（Minor-4）注释说的说明不存在 | 同一测试文件金额用例的注释改为指向 `t13-order-detail/README.md` 的「金额」一条（JSON mock 写不了说明），不往 rules.md 加字（AI 系统提示词余量） | — |
| 4（Minor-5）旧状态名 `pending-pay` | `packages/blocks/src/order-action-bar/rules.md`「Props 与期望的 mock 路径」一句与「示例」的 states 改为现行的 `pendingPayment`（含 `riderVisible`、状态行 patch，与 `content/pages/order-detail/page.json` 一致）；第 72 行「写 `pending-pay` 等旧状态值会报错」是反例，保留 | AI 系统提示词仍为 68,988 / 80,000 字 |
| 5（Minor-6）用例名说了没断言的内容 | `packages/blocks/test/browser/order-detail-blocks.test.tsx`「20g饲料待领取」用例补断言：箭头与 ui Icon「Right 2」16 同一图形、宽 16、与文字间距 3 | RED：`red-reward-arrow.log`（右组 gap 临时改 `space.6`，`expected 6 to be close to 3`）；GREEN：`green-order-detail-blocks.log` |

断言变化只有增加，没有删改或放宽既有断言。RED 产生的 2 张失败截图已删除。
