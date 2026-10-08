// 间距阶梯：`space.*`（数字阶梯 0-72，加 card.padding/page.gutter 两个具名值）。按实际像素值从小到大
// 排序展示，一条横条的宽度就是这个变量本身的值，直观对比阶梯间的大小关系。
//
// 原始值（阶段 2 任务 7 修复轮 1，重要项 1，ruling P2-R7）：`dimension.*`（27 条像素原始阶梯，
// 语义层 space/size/radius 都是它的别名）挂在这个页面——三个语义阶梯里选一个放，选间距页是因为
// dimension 本身就是"更细的像素刻度"，跟间距阶梯的展示方式（横条宽度=取值）最一致；尺寸/圆角页
// 各自留一句话链接过来，不重复渐染三遍原始值。
import { Link } from 'react-router'
import { dimensionTokens, pxValue, spacingTokens } from '../../data/tokens.js'
import { DocsHeading } from '../../layout/DocsHeading.js'
import { TokenRow } from './TokenRow.js'

export function SpacingScale() {
  const sorted = [...spacingTokens].sort((a, b) => pxValue(a.value) - pxValue(b.value))
  const sortedDimension = [...dimensionTokens].sort((a, b) => pxValue(a.value) - pxValue(b.value))
  return (
    <div className="flex flex-col gap-32">
      <div className="flex flex-col">
        {sorted.map((t) => (
          <TokenRow key={t.path} token={t} preview={<div className="h-16 rounded-4 docs-bg-accent" style={{ width: `var(${t.cssVar})` }} />} />
        ))}
      </div>
      <section>
        <DocsHeading level={2} className="mb-4 type-header-18 docs-fg">原始值</DocsHeading>
        <p className="mb-16 type-standard-12 docs-fg-subtle">
          像素原始阶梯（`dimension.*`）；上面的间距阶梯与
          <Link className="docs-fg-accent" to="/tokens/size">
            尺寸
          </Link>
          、
          <Link className="docs-fg-accent" to="/tokens/radius">
            圆角
          </Link>
          两个阶梯都是这些原始值的别名。业务代码不应直接使用原始值。
        </p>
        <div className="flex flex-col">
          {sortedDimension.map((t) => (
            <TokenRow key={t.path} token={t} preview={<div className="h-16 rounded-4 docs-bg-accent" style={{ width: `var(${t.cssVar})` }} />} />
          ))}
        </div>
      </section>
    </div>
  )
}
