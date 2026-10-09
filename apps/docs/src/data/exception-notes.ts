// 「设计变量 · 覆盖率」页「已登记例外」一节的说明文字（解耦修复轮 1，评审 I-4）。
// 例外本身是治理记录：governance/decisions/phase-*.json 里 kind 为 exception、状态为已接受的决定，标题、摘要、细节
// 是历史原文，原样保留在治理记录里，文档站不渲染（也不打进构建产物，见 scripts/governance-decisions-plugin.ts）。
// 这里是文档站自己写的一句中性说明，按例外 id 对应；页面同时显示 id、取值、状态与「来源：治理记录」。
// 新登记或推翻例外时同步改这里——apps/docs/test/coverage.test.ts 检查每条生效例外都有说明、说明里没有已不生效的例外。
export const EXCEPTION_NOTES: Record<string, string> = {
  'exception.typography-auto-line-height':
    '行高为 auto（没有显式行高）的文字样式：设计变量的文字样式只登记具体像素行高，覆盖率比对对 auto 一律判为未命中，登记为例外。',
  'exception.radius-full-round': '用不小于元素一半尺寸的圆角（100、40、22）做出完全圆角，与 radius.full 是同一个意图，归并到 radius.full。',
  'exception.spacing-space-between-artifact':
    '「常见问题」标题行导出的 227px 间距，是弹性布局在一个实例宽度下的具体结果，不是可复用的间距档位。',
  'exception.opacity-binary-visibility': '透明度 0 只用来在选中与未选中之间隐藏元素，是二元开关，不是需要进阶梯的透明度取值。',
  'exception.snap-frenzy-price-tag-bg-to-red-50':
    '疯抢价标签底色 #FFF0F0 与 color.red.50（#FFF5F5）的色差 ΔE2000 = 2.19，略高于自动归并阈值，视为同一个极浅红底，归并到 color.red.50。',
  'exception.approximate-or-missing-font-family':
    '两组文字样式的 Figma 规格字族与普查读到的字族不同（未内置字体的近似替换、默认字族的继承），归并到已有的组件变量。',
  'exception.fzcuyuan-decorative-one-off-font': '「商品图-三」图片角标上的 FZCuYuan 手写体只在这一处使用，是一次性的装饰字体。',
  'exception.insufficient-attribution-evidence':
    '4 组取值的出处证据不足（只有数字节点 id，或找不到对应的组件），暂不新增变量，留待下次普查重新核对。',
  'exception.menu-triangle-border-css-hack': 'Menu 三角箭头的 7px 是用边框拼出三角形的几何宽度，不是描边宽度的设计取值。',
  'exception.review-area-rate-label-tracking-glyph':
    '评价区「近1个月好评率」里单独一个「率」字多了 3px 字距，判断为导出时的偶然调整，不为此新增变量。',
}
