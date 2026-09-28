// Track E（final-review.md I7/I8，fix-wave.md Track E）：单一来源记录"哪些契约的截图循环不在
// components.test.tsx 里"。7 个契约（Dialog/Menu/Sheet/Toast/ImageViewer/Swiper/InfiniteScroll）
// 各自在专属文件里起自己的"每个契约每个示例截图一次"循环——历史原因见 packages/ui/README.md
// 「浏览器测试约定」：这曾经是 component-standard.md 规则 11 的强制要求（antd 的全局 body CSS 会让
// 混在同一个文件里的其它截图偶发测不准），Track E 已经用 styles.css 的 `:root body` 规则收敛了这个
// 环境差异（根因不再存在，规则本身已退休，见 rules 11 的更新），但迁移这 7 个契约回
// components.test.tsx 不在本轮范围，保留既有文件不变。
//
// 两处消费方都从这里 import，不再各自维护一份列表：
// - `test/browser/components.test.tsx` 用它从派生的 `demoSets` 里排除这 7 个契约（避免同一个契约在
//   两个文件里各截一次、产生重复的同名截图断言）；
// - `test/screenshot-completeness.test.ts` 用它算出每个契约的截图基准应该去哪个
//   `__screenshots__/<file>/` 子目录下找。
//
// Track F 控制器追加范围：这份表原来是一份手写的 Record<契约名, 文件名>，同时承担"这是不是 antd
// 封装组件"与"截图循环具体在哪个文件"两件事——前者其实已经是契约自己的 `base` 字段（如
// 'antd-mobile/Popup'）能回答的问题，不该在这里重复声明真假、也不该指望人一直记得同步。改成：
// - `ANTD_BASE_CONTRACT_NAMES`：从 contracts 的 `base` 字段直接派生，新增一个 antd 封装组件只要
//   照惯例写了 `base: 'antd-mobile/Xxx'`，就会自动出现在这个集合里，不需要改这个文件；
// - `FILE_LOCATION`：只剩"文件在哪"这一件不可能从契约数据派生的物理事实（Sheet/Toast/ImageViewer
//   共享 overlays.test.tsx，Swiper/InfiniteScroll 各自有专属文件），加上 Dialog/Menu 两个不是 antd
//   封装、但历史上共享 overlays.test.tsx 的自研组件（task-10-report.md 的 antd-vs-自研决策）——
//   这两项不可能从 base 派生，是仅剩的、必须手写的登记；
// - `screenshot-registry.test.ts` 守卫两者不会脱节：新增/移除一个 antd 封装组件、或改了某个组件的
//   base 却忘了同步这张表，测试会直接报错，而不是像 Track E 报告记录的那样"静默产生一张冗余截图"。
import { contracts } from '../src/contracts.js'

/** contracts 里真正声明了 antd-mobile base 的契约名集合——从契约派生，不是这个文件自己维护。 */
export const ANTD_BASE_CONTRACT_NAMES: ReadonlySet<string> = new Set(
  contracts.filter((c) => c.base?.startsWith('antd-mobile/')).map((c) => c.name),
)

/** "截图循环在哪个文件"这件事本身（物理事实，不可能从契约数据派生）。键的合法性（是否对应一个
 * 真正的 antd 封装，或者是记录在案的 Dialog/Menu 例外）由 screenshot-registry.test.ts 核对。 */
export const ANTD_WRAPPER_SCREENSHOT_FILES: Readonly<Record<string, string>> = {
  Dialog: 'overlays.test.tsx',
  Menu: 'overlays.test.tsx',
  Sheet: 'overlays.test.tsx',
  Toast: 'overlays.test.tsx',
  ImageViewer: 'overlays.test.tsx',
  Swiper: 'swiper.test.tsx',
  InfiniteScroll: 'infinite-scroll.test.tsx',
}
