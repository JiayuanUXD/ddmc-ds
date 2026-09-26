// 全局搜索（阶段 2 任务 7 需求 3）：按路径、中文名、取值过滤「设计变量」栏目覆盖的全部变量（阶段 2
// 任务 7 修复轮 1起，覆盖除 app 层外的全部变量——十一个类别 + dimension.*/font.* 原始值 + 全部
// 组件值，见 data/tokens.ts 的 allCategorizedTokens 注释），不局限于当前所在的类别——搜索结果按
// 类别分组展示，点进某一条会跳到它所在的类别页。类别中文名改从 data/token-categories.ts 的
// TOKEN_CATEGORY_LABELS 派生（修复轮 1，minor 3.1：单一定义，不再在这里另维护一份）。
import { Link } from 'react-router'
import { categoryRouteFor, formatTokenValue, searchTokens } from '../../data/tokens.js'
import { TOKEN_CATEGORY_LABELS } from '../../data/token-categories.js'

export interface TokenSearchProps {
  query: string
  onQueryChange: (query: string) => void
}

export function TokenSearch({ query, onQueryChange }: TokenSearchProps) {
  return (
    <label className="flex w-full flex-1 items-center gap-8">
      <span className="shrink-0 type-standard-12 text-secondary">搜索</span>
      <input
        type="search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="按路径、中文名或取值搜索全部设计变量"
        className="w-full rounded-8 border border-default bg-card px-9 py-4 type-standard-12 text-primary"
      />
    </label>
  )
}

export function TokenSearchResults({ query }: { query: string }) {
  const results = searchTokens(query)

  if (results.length === 0) {
    return <p className="type-standard-14 text-secondary">没有找到匹配「{query}」的设计变量。</p>
  }

  return (
    <div className="flex flex-col gap-8">
      <p className="type-standard-12 text-tertiary">找到 {results.length} 条匹配的设计变量</p>
      <ul className="flex flex-col">
        {results.map((t) => {
          const category = categoryRouteFor(t)
          return (
            <li key={t.path} className="flex flex-wrap items-center justify-between gap-16 border-b border-subtle py-12">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-8">
                  <span className="type-standard-12 text-primary">{t.label}</span>
                  {category && <span className="type-standard-11 text-tertiary">{TOKEN_CATEGORY_LABELS[category] ?? category}</span>}
                </div>
                <div className="break-all type-standard-11 text-tertiary">{t.path}</div>
                <div className="type-standard-11 text-secondary">{formatTokenValue(t)}</div>
              </div>
              {category && (
                <Link className="shrink-0 type-standard-12 text-brand" to={`/tokens/${category}`}>
                  查看类别
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
