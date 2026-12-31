// 设计负责人 2026-10-14「分割线用 #515151」，主会话裁定这是全部分割线：从 描边·默认 color.border.default 里分出 描边·分割线 color.border.divider
// （浅色同为 #E6E6E6，夜间 #515151），用描边·默认画分割线的组件都改用它；描边·默认（夜间按对照表 #E6E6E6 → #2D2D2D）只管标签、胶囊、下拉框这类外框描边。
// 两者浅色同值，用错了浅色看不出来，只有暗色才露馅，所以这里守住：组件与应用源码里还在用描边·默认的地方恰好是下面这些外框描边，
// 以后新加一处（不管是分割线还是描边）都会报出来，按用途选 描边·分割线 或 描边·默认 之后再更新名单。
// 证据：docs/superpowers/reports/2026-10-14-dark-decisions-evidence/README.md「裁定后的补充修改」。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { listFiles, REPO_ROOT } from './current-files.js'

/**
 * 引用描边·默认的写法：vars 访问（点号或方括号）、Tag 等按设计变量路径取色的字符串（单双引号都算）、Tailwind 工具类、CSS 变量、设计变量源文件里的别名。
 * 仓库里现在只有 vars.color.border.default、'color.border.default'、border-default、--color-border-default、{color.border.default} 几种（评审 Minor 4：补上双引号与方括号）
 */
const BORDER_DEFAULT = /vars\.color\.border(?:\.default\b|\[['"]default['"]\])|['"]color\.border\.default['"]|\bborder-default\b|--color-border-default\b|\{color\.border\.default\}/g
// 灰色按钮描边也是外框；同时登记语义别名与组件中的实际使用。
const BUTTON_OUTLINE = /\{color\.border\.button\}|vars\.button\.neutralBorder\b/g
const countOutlineUses = (text: string) => [...stripComments(text).matchAll(BORDER_DEFAULT)].length + [...stripComments(text).matchAll(BUTTON_OUTLINE)].length

/** 去掉 // 与 /* *\/ 注释（注释里写到描边·默认不算用到） */
function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
}

/** 使用描边·默认或按钮描边的地方：文件 → 次数与用途（都是外框描边或不是线的底色，不是分割线） */
const OUTLINE_USES: Record<string, { count: number; use: string }> = {
  'packages/biz/src/coupon-card/parts.tsx': { count: 1, use: '新版提单不可用券的外框描边，不是券内范围分割线' },
  'packages/blocks/src/payment-result-content/parts/payment-benefit-bar/PaymentBenefitBar.tsx': { count: 1, use: '普通审查外观的绿卡权益摘要外框，不是分割线' },
  'packages/biz/src/cart-gift-card/CartGiftCard.tsx': {count:1,use:'失效限量赠品标签的外框描边，非分割线'},
  'packages/tokens/src/component/cart-gift-card.dark.json': {count:1,use:'限量赠品标签夜间外框描边，非分割线'},
  'packages/biz/src/search-quick-filter/SearchQuickFilter.tsx':{count:1,use:'图片快筛的外框描边，不是分割线'},
  'apps/export/src/viewer/Viewer.tsx': { count: 2, use: '导出查看器工具条两个下拉框的外框' },
  'packages/biz/src/icon-grid/IconGrid.tsx': { count: 1, use: '金刚区分页指示器的轨道底色（不是线）' },
  'packages/biz/src/location-bar/LocationBar.tsx': { count: 1, use: '首页亮色氛围底下的站点胶囊外框描边，不是分割线' },
  'packages/blocks/src/home-header/home-header.css': { count: 1, use: '上滑吸顶态配送时效胶囊的外框描边，不是分割线' },
  'packages/blocks/src/order-item-corridor/index.tsx': { count: 1, use: '说明标签（Tag）的外框描边' },
  'packages/blocks/src/order-item/index.tsx': { count: 1, use: '灰色说明标签（Tag）的外框描边' },
  'packages/blocks/src/product-summary/index.tsx': { count: 1, use: '规格小胶囊的外框描边' },
  'packages/blocks/src/service-bar/index.tsx': { count: 1, use: '资质/服务小标签的外框描边' },
  'packages/tokens/src/app/docs.json': { count: 1, use: '文档站外壳的边框（app 层，深色另见 docs.dark.json）' },
  'packages/tokens/src/component/button.json': { count: 1, use: '灰色按钮外框描边引用 color.border.button，不是分割线' },
  'packages/ui/src/button/Button.tsx': { count: 1, use: 'neutral 灰色按钮的内侧外框描边，使用 button.neutral-border' },
  'packages/tokens/src/component/cart-button.dark.json': { count: 1, use: '缺货加购按钮的描边（夜间取值）' },
  'packages/tokens/src/component/stepper.dark.json': { count: 1, use: '步进器三格各自的描边（夜间取值）' },
  'packages/ui/src/sheet/sheet.css': { count: 1, use: '半屏面板给将来嵌入的 antd-mobile 控件预留的 --adm-color-border（外框），目前没有组件画它' },
}

describe('描边·默认与按钮描边只管外框描边，分割线用 描边·分割线（设计负责人 2026-10-14，主会话裁定）', () => {
  it('packages/*/src、apps/*/src 里使用 color.border.default 或灰色按钮描边的地方恰好是登记的这些外框描边（次数也对得上）', () => {
    const files = listFiles().filter((f) => /^(packages|apps)\/[^/]+\/src\/.+\.(tsx?|css|json)$/.test(f))
    expect(files.length).toBeGreaterThan(500)
    const found: Record<string, number> = {}
    for (const rel of files) {
      const n = countOutlineUses(readFileSync(join(REPO_ROOT, rel), 'utf8'))
      if (n > 0) found[rel] = n
    }
    expect(found).toEqual(Object.fromEntries(Object.entries(OUTLINE_USES).map(([rel, { count }]) => [rel, count])))
  })

  // 评审 Minor 4：守卫自己的反证——这些写法都要被认出来，描边·分割线与注释里的不算
  it('认得出各种写法：单双引号的设计变量路径、vars 的点号与方括号访问、工具类、CSS 变量、别名；不把描边·分割线和注释算进去', () => {
    for (const sample of [
      `tone={{ border: "color.border.default" }}`,
      `tone={{ border: 'color.border.default' }}`,
      `borderColor: vars.color.border.default`,
      `borderColor: vars.color.border['default']`,
      `borderColor: vars.color.border["default"]`,
      `className="border-b border-default"`,
      `--adm-color-border: var(--color-border-default);`,
      `"$value": "{color.border.default}"`,
    ]) expect(countOutlineUses(sample), sample).toBe(1)
    for (const sample of [
      `borderColor: vars.color.border.divider`,
      `className="border-divider"`,
      `// 原来用 vars.color.border.default`,
      `/* 'color.border.default' */`,
    ]) expect(countOutlineUses(sample), sample).toBe(0)
  })

  it('每条登记都写了用途', () => {
    for (const [rel, { use }] of Object.entries(OUTLINE_USES)) expect(use.length, rel).toBeGreaterThan(5)
  })
})
