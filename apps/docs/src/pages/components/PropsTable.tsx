// API 参考里的几张表（方案 §5.2），表格样式照 HeroUI。回调、事件保留「英文名 / 中文名 / 载荷字段 / 说明」四列；
// 状态、变体用「中文名（英文名）」一列，与之前的展示约定一致。
import type { ContractCallback, ContractEvent, ContractState, ContractVariant } from '@ddmc-ds/ui/contracts'
import { defaultText, describeProps, describeType, isRequired } from './props-format.js'
import type { PropsTableSchema } from './props-format.js'

export type { PropsTableSchema } from './props-format.js'

export function PropsTable({ schema }: { schema: PropsTableSchema }) {
  const entries = Object.entries(schema.properties ?? {})
  if (entries.length === 0) return <p className="docs-text-body docs-fg-muted">该组件没有参数。</p>
  return (
    <div className="docs-table-wrap">
      <table className="docs-table">
        <thead>
          <tr>
            <th>参数</th>
            <th>类型</th>
            <th>默认值</th>
            <th>说明</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([key, prop]) => (
            <tr key={key}>
              <td>
                <code className="docs-inline-code docs-inline-code-nowrap">{key}</code>
                {isRequired(schema, key) && (
                  <>
                    <span className="docs-required" aria-hidden="true">
                      *
                    </span>
                    {/* 读屏读得到的「必填」：视觉上隐藏的文字，比 span 上的 aria-label 可靠（评审 M5） */}
                    <span className="sr-only">必填</span>
                  </>
                )}
              </td>
              <td>
                <code className="docs-inline-code">{describeType(prop)}</code>
              </td>
              <td>{defaultText(prop)}</td>
              <td>
                <div className="docs-fg">{prop.label ?? '—'}</div>
                {prop.description && <div>{prop.description}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function payloadFieldsOf(item: ContractCallback | ContractEvent): string {
  if (!item.payload) return '—'
  const fields = Object.keys(item.payload.shape)
  return fields.length > 0 ? fields.join('、') : '—'
}

export function EventLikeTable({ items }: { items: readonly (ContractCallback | ContractEvent)[] }) {
  return (
    <div className="docs-table-wrap">
      <table className="docs-table">
        <thead>
          <tr>
            <th>英文名</th>
            <th>中文名</th>
            <th>载荷字段</th>
            <th>说明</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.name}>
              <td>
                <code className="docs-inline-code docs-inline-code-nowrap">{item.name}</code>
              </td>
              <td>{item.label}</td>
              <td>{payloadFieldsOf(item)}</td>
              <td>{item.description ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** 变体、状态的参数：一整段没有空格的 JSON，过长的字符串已缩短（describeProps），允许在任意位置折行 */
function propsText(props: unknown) {
  return props ? <code className="docs-inline-code docs-inline-code-wrap">{describeProps(props)}</code> : '—'
}

/** 变体：中文名、英文名分两列（与状态表的「中文名（英文名）」写法区分，避免同名文字重复出现） */
export function VariantsTable({ variants }: { variants: readonly ContractVariant[] }) {
  return (
    <div className="docs-table-wrap">
      <table className="docs-table">
        <thead>
          <tr>
            <th>变体</th>
            <th>英文名</th>
            <th>参数</th>
          </tr>
        </thead>
        <tbody>
          {variants.map((variant) => (
            <tr key={variant.name}>
              <td>{variant.label}</td>
              <td>
                <code className="docs-inline-code docs-inline-code-nowrap">{variant.name}</code>
              </td>
              <td>{propsText(variant.props)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** 状态：沿用「中文名（英文名）」的展示约定（阶段 3 任务 2 需求 3，docs.test.tsx 按这个文字断言） */
export function StatesTable({ states }: { states: readonly ContractState[] }) {
  return (
    <div className="docs-table-wrap">
      <table className="docs-table">
        <thead>
          <tr>
            <th>状态</th>
            <th>参数</th>
          </tr>
        </thead>
        <tbody>
          {states.map((state) => (
            <tr key={state.name}>
              <td>
                {state.label}（{state.name}）
              </td>
              <td>{propsText(state.props)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
