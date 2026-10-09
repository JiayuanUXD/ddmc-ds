# 文档站组件预览两处调整的证据（设计负责人 2026-10-09）

分支 `docs/preview-polish`（基于 main `5cb234b`），工作树 `.claude/worktrees/docs-preview-polish`。环境见 `gates/arch.txt`（arm64，不用 timeout，不 playwright install，构建与测试依次执行）。

## 截图 `screenshots/`

1440 宽，浅色、深色各一组，`before-*` 是改动前（基线代码的开发服务器），`after-*` 是改动后：

- `*-component-example-*.png`：组件页（`/components/Button`）「示例」第一张卡片（预览区 + 代码），设备框的描边去掉了；
- `*-overview-*.png`：组件总览 `/components` 整页（先滚一遍让懒加载的缩略图都加载），组件在卡片缩略区里居中；
- `supplement/`：改动后的补充——骨架示例（`/components/PrimaryTemplate` 用法预览）与页面预览（`/pages` 第一个页面），用来说明圆角的取舍与页面预览也受影响。

截图脚本 `scripts/shoot.mjs`、`scripts/supplement.mjs`（playwright，开发服务器开在 5191 端口）。截图前后都无损重压缩过（sharp `png({ compressionLevel: 9 })`）。

## 实测：几类组件的截图里内容在哪（`measure/content-boxes.tsv`）

每个契约的缩略图是第一个示例的截图基准图（宽度都是设备宽度 390）。「内容」= 铺在浅色画布色 `docs.color.stage`（#FFFFFF，组件截图的底色）上之后与画布色不同的像素，
`scripts/content-boxes.mts` 用文档站插件同一个函数量出全部 95 个，并按 1440 宽总览的缩略区内框（259×196，画布留白 16）算出显示缩放：

| 类别 | 例子 | 原图 | 内容包围盒 | 显示缩放 | 处理 |
|---|---|---|---|---|---|
| 基础组件（小） | Button | 390×30 | 0,0 52×30（最左边） | 1.000 | 裁出内容，真实尺寸居中 |
| 基础组件（通栏） | NavBar | 390×42 | 17,5 368×27 | 0.618 | 宽度放不下，等比缩小居中 |
| 楼层 | SoulRecipe | 390×390 | 18,19 306×353（偏左上） | 0.465 | 高度放不下，等比缩小居中 |
| 浮层（无遮罩） | Menu | 390×844 | 260,86 130×128（右上角） | 1.000 | 只剩菜单本身，真实尺寸居中 |
| 浮层（无遮罩） | Toast | 390×844 | 143,395 104×54 | 1.000 | 同上 |
| 浮层（整屏遮罩） | Sheet / Dialog | 390×844 | 整屏（遮罩与画布色不同） | 0.197 / 0.194 | 整屏完整显示，等比缩小居中，不裁 |
| 骨架 | PrimaryTemplate | 390×844 | 整屏 | 0.194 | 同上 |

改动前缩略图是整张截图按缩略区缩放（通栏的图约 0.66，整屏的图按高度约 0.23，图本身还带 1px 边框），组件靠左上；改动后整屏类的缩放约 0.19
（四周留了画布留白），比原来小一些。

## TDD `tdd/`

- `red-browser.log`：先改测试、不改实现，跑 4 个浏览器测试文件——13 条失败，都是预期的原因（设备框边框 1px、Button/SoulRecipe/Menu 内容中心横向偏 111.5/11.9/29.9px、
  总览没有浅色画布那一层）；失败截图已删。
- `green-browser.log`：实现之后同一批 116 条全部通过。
- `counterproof-no-height-fit.log`：反证——把裁切框宽度里「按缩略区高度折算」那一项换成一个很大的值，整屏类与 SoulRecipe 被缩略区裁掉，`没有被裁掉` 的断言抓到（5 条失败），之后改回。
- `red-unit-against-baseline-plugin.log` / `green-unit.log`：插件的单元测试（包围盒算法、画布色来源、依赖文件登记）是实现之后补的，补测时把插件换回基线版本跑一遍是红的，换回来是绿的。

## 门禁 `gates/`（提交前在工作区上跑，工作区内容就是之后的提交 `ce2e3ab`：提交后 `git diff ce2e3ab` 除本目录外为空）

| 门禁 | 结果 |
|---|---|
| g01 `pnpm -r run typecheck` | exit 0 |
| g02 `pnpm lint:tokens` | exit 0，532 个文件无写死数值 |
| g03 `pnpm --filter @ddmc-ds/docs test` | exit 0，54 个文件、1,249 条 |
| g04 `pnpm docs:build` | exit 0 |
| g05 首屏入口 | 307,653 字节，与基线（`82f2069` 的门禁记录，之后到 `5cb234b` 只改了文档）相同；总览页按需 chunk 64.89 → 72.37 kB（gzip 9.27 → 10.80，多了包围盒数据），样式表 109.28 → 109.77 kB |
| g06 `pnpm -r --no-bail run test` | 第 2 次 exit 0：223 个文件、7,315 条（比 `82f2069` 多 11 条，都是这次新增的）。第 1 次只有 `manifest-fields-plugin.test.ts` 的文件监视用例 5 秒内没等到 change 事件（与本改动无关，上一轮也记过同样的偶发，见 `2026-10-09-drop-component-values-evidence/tdd/green-docs-unit-run1-watcher-flake.log`），单独跑 3 次都通过，日志留在 `g06-all-test-run1-watcher-flake.log` |
| g07 / g08 | 工作区只有本次改动；没有失败截图 |

没有新增或改动设计变量（只用了已有的 `--space-16`、`--radius-8`、`--radius-12`、`docs.color.stage`），所以没有跑 `pnpm tokens:build`，`packages/tokens/dist` 不变；
各包的截图基准图没有变化。
