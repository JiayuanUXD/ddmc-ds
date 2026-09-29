// 尺寸阶梯：`size.*`（数字阶梯 0-72，加图标 icon.12/16/24/32、最小触控 touch.min 等具名值）。与间距
// 阶梯的展示方式一致（按实际像素值从小到大排序），但用一个正方形色块而不是横条——尺寸阶梯里的
// 具名值（图标、触控热区）本身描述的是"宽=高"的正方形控件，横条会暗示"只有宽度有意义"，
// 对这些具名值是误导。
//
// 原始值（阶段 2 任务 7 修复轮 1，重要项 1）：尺寸阶梯本身也是 `dimension.*` 的别名，但原始值
// 只在间距页渐染一次（见 SpacingScale.tsx 顶部注释），这里只留一句话链接过去，不重复渐染。
import { Link } from 'react-router'
import { pxValue, sizeTokens } from '../../data/tokens.js'
import { TokenRow } from './TokenRow.js'

export function SizeScale() {
  const sorted = [...sizeTokens].sort((a, b) => pxValue(a.value) - pxValue(b.value))
  return (
    <div className="flex flex-col gap-16">
      <p className="type-standard-12 docs-fg-subtle">
        尺寸阶梯是像素原始值（`dimension.*`）的别名，原始阶梯见
        <Link className="docs-fg-accent" to="/tokens/spacing">
          间距页的「原始值」一节
        </Link>
        。
      </p>
      <div className="flex flex-col">
        {sorted.map((t) => (
          <TokenRow
            key={t.path}
            token={t}
            preview={<div className="rounded-4 docs-bg-accent" style={{ width: `var(${t.cssVar})`, height: `var(${t.cssVar})` }} />}
          />
        ))}
      </div>
    </div>
  )
}
