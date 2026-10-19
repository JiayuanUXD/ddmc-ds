// 尺寸阶梯：`size.*`（数字阶梯 0-72，加图标 icon.12/16/24/32、最小触控 touch.min 等具名值）。与间距
// 阶梯的展示方式一致（按实际像素值从小到大排序），但用一个正方形色块而不是横条——尺寸阶梯里的
// 具名值（图标、触控热区）本身描述的是"宽=高"的正方形控件，横条会暗示"只有宽度有意义"，
// 对这些具名值是误导。
//
// 原始值（阶段 2 任务 7 修复轮 1，重要项 1）：尺寸阶梯本身也是 `dimension.*` 的别名，但原始值
// 不单独展示；页面使用对应的语义阶梯。
import { sizeTokens } from '../../data/tokens.js'
import { DocsHeading } from '../../layout/DocsHeading.js'
import { TokenRow } from './TokenRow.js'

export function SizeScale() {
  const groups = [
    { title: '图标尺寸', items: [
      { path: 'size.icon.12' }, { path: 'size.icon.16' }, { path: 'size.icon.24' }, { path: 'size.icon.32' },
    ] },
    { title: '按钮高度', items: [
      { path: 'size.20', note: '小号按钮（small）高度' },
      { path: 'size.24', note: '中号按钮（medium）高度' },
      { path: 'size.30', note: '大号按钮（large）高度' },
      { path: 'size.42', note: '超大号按钮（xlarge）高度' },
    ] },
    { title: '图片尺寸', items: [
      { path: 'size.thumbnail.md' }, { path: 'size.avatar.md' },
    ] },
    { title: '触控区域', items: [
      { path: 'size.touch.min', note: '最小触控区域为 44 × 44px；可大于图标或按钮本身的可见尺寸。' },
    ] },
  ]
  return (
    <div className="flex flex-col gap-32">
      {groups.map(({ title, items }) => (
        <section key={title}>
          <DocsHeading level={2} className="mb-16 type-header-18 docs-fg">{title}</DocsHeading>
          <div className="flex flex-col">
        {items.map(({ path, ...item }) => {
          const t = sizeTokens.find((token) => token.path === path)!
          return (
          <TokenRow
            key={t.path}
            token={t}
            note={'note' in item ? item.note : undefined}
            preview={<div className="rounded-4 docs-bg-accent" style={{ width: `var(${t.cssVar})`, height: `var(${t.cssVar})` }} />}
          />
          )
        })}
          </div>
        </section>
      ))}
    </div>
  )
}
