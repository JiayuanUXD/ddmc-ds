// 层级：`z.*`（基础/吸顶/下拉菜单/浮层/半屏面板/轻提示）。z-index 数值本身（0/10/50/100/200/300）
// 之间的比例没有可视化意义（不是"300 比 100 高 3 倍"那种物理量），这里只借尺寸阶梯里六个依次
// 变大的现成挡位，按层级由低到高的名次（不是数值本身）分别映射一档，画成一排由矮到高的柱子——
// 单纯直观地传达"排在后面的层级盖在前面的上面"，不暗示任何数值比例关系。
import { sizeTokens, zTokens } from '../../data/tokens.js'
import { TokenRow } from './TokenRow.js'

const RANK_SIZE_PATHS = ['size.8', 'size.16', 'size.24', 'size.32', 'size.44', 'size.72']

export function ZIndexScale() {
  const sorted = [...zTokens].sort((a, b) => (a.value as number) - (b.value as number))
  return (
    <div className="flex flex-col">
      {sorted.map((t, i) => {
        const rankSize = sizeTokens.find((s) => s.path === RANK_SIZE_PATHS[Math.min(i, RANK_SIZE_PATHS.length - 1)])
        return (
          <TokenRow
            key={t.path}
            token={t}
            preview={
              <div className="flex h-72 w-16 items-end">
                <div className="w-16 rounded-4 docs-bg-accent" style={{ height: rankSize ? `var(${rankSize.cssVar})` : undefined }} />
              </div>
            }
          />
        )
      })}
    </div>
  )
}
