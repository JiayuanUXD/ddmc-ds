// 「API 参考」（方案 §5.2，照 HeroUI 的 API Reference）：参数、回调、事件、变体、状态，空的小节整块隐藏。
import type { Contract } from '@ddmc-ds/ui/contracts'
import type { ZodRawShape } from 'zod'
import { DocsHeading } from '../../layout/DocsHeading.js'
import { EventLikeTable, PropsTable, StatesTable, VariantsTable } from './PropsTable.js'
import type { PropsTableSchema } from './PropsTable.js'

export function ApiSection({ contract }: { contract: Contract<ZodRawShape> | undefined }) {
  const callbacks = contract?.callbacks ?? []
  const events = contract?.events ?? []
  const variants = contract?.variants ?? []
  const states = contract?.states ?? []
  return (
    <section className="docs-section">
      <DocsHeading level={2} id="api" className="docs-text-h2 docs-fg">
        API 参考
      </DocsHeading>
      <DocsHeading level={3} id="api-props" className="docs-text-h3 docs-fg">
        参数
      </DocsHeading>
      <PropsTable schema={(contract?.jsonSchema ?? {}) as PropsTableSchema} />
      {callbacks.length > 0 && (
        <>
          <DocsHeading level={3} id="api-callbacks" className="docs-text-h3 docs-fg">
            回调
          </DocsHeading>
          <EventLikeTable items={callbacks} />
        </>
      )}
      {events.length > 0 && (
        <>
          <DocsHeading level={3} id="api-events" className="docs-text-h3 docs-fg">
            事件
          </DocsHeading>
          <EventLikeTable items={events} />
        </>
      )}
      {variants.length > 0 && (
        <>
          <DocsHeading level={3} id="api-variants" className="docs-text-h3 docs-fg">
            变体
          </DocsHeading>
          <VariantsTable variants={variants} />
        </>
      )}
      {states.length > 0 && (
        <>
          <DocsHeading level={3} id="api-states" className="docs-text-h3 docs-fg">
            状态
          </DocsHeading>
          <StatesTable states={states} />
        </>
      )}
    </section>
  )
}
