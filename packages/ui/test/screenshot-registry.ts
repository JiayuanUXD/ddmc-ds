// Track E（final-review.md I7/I8，fix-wave.md Track E）：单一来源记录"哪些契约的截图循环不在
// components.test.tsx 里"。7 个用到 antd-mobile 的契约（Dialog/Menu/Sheet/Toast/ImageViewer/
// Swiper/InfiniteScroll）各自在专属文件里起自己的"每个契约每个示例截图一次"循环——历史原因见
// packages/ui/README.md「浏览器测试约定」：这曾经是 component-standard.md 规则 11 的强制要求（antd
// 的全局 body CSS 会让混在同一个文件里的其它截图偶发测不准），Track E 已经用 styles.css 的
// `:root body` 规则收敛了这个环境差异（根因不再存在，规则本身已退休，见 rules 11 的更新），但迁移
// 这 7 个契约回 components.test.tsx 不在本轮范围，保留既有文件不变。
//
// 两处消费方都从这里 import，不再各自维护一份列表：
// - `test/browser/components.test.tsx` 用它从派生的 `demoSets` 里排除这 7 个契约（避免同一个契约在
//   两个文件里各截一次、产生重复的同名截图断言）；
// - `test/screenshot-completeness.test.ts` 用它算出每个契约的截图基准应该去哪个
//   `__screenshots__/<file>/` 子目录下找。
export const ANTD_WRAPPER_SCREENSHOT_FILES: Readonly<Record<string, string>> = {
  Dialog: 'overlays.test.tsx',
  Menu: 'overlays.test.tsx',
  Sheet: 'overlays.test.tsx',
  Toast: 'overlays.test.tsx',
  ImageViewer: 'overlays.test.tsx',
  Swiper: 'swiper.test.tsx',
  InfiniteScroll: 'infinite-scroll.test.tsx',
}
