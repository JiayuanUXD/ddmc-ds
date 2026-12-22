import { useRef } from 'react'
import type { z } from 'zod'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { scrollFeedUnderHeader } from '../supermarket-scroll.js'
import { useStandalone } from '../use-standalone.js'
import { supermarketCategoriesDef, type supermarketCategoriesProps } from './supermarket-categories.contract.js'

type CategoriesProps = z.infer<typeof supermarketCategoriesProps> & { onSelect?: (payload: { id: string }) => void }

function SupermarketCategories({ items, activeId, onSelect: select }: CategoriesProps) {
  const root = useRef<HTMLDivElement>(null)
  const standalone = useStandalone(root)
  const box = `calc(${vars.supermarketCategories.iconSize} + ${vars.size['2']})`
  return (
    <div
      ref={root}
      data-part="supermarket-categories"
      className="relative grid grid-cols-5"
      style={{
        // 在页面里上沿叠住头图；单独展示时没有头图可叠
        marginTop: standalone ? undefined : `calc(-1 * ${vars.space['14']})`,
        borderTopLeftRadius: vars.radius.card,
        borderTopRightRadius: vars.radius.card,
        background: `linear-gradient(to bottom, ${vars.color.bg.card} 70%, ${vars.color.bg.page})`,
        paddingTop: vars.space['12'],
        paddingBottom: vars.space['9'],
        paddingLeft: vars.space['9'],
        paddingRight: vars.space['9'],
        rowGap: vars.space['9'],
      }}
    >
      {items.map((item) => {
        const active = item.id === activeId
        return (
          <OptionalPressable
            key={item.id}
            aria-pressed={active}
            onPress={
              select &&
              (() => {
                select({ id: item.id })
                // 选完分类直接看商品：滚到分类吸顶的位置
                const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
                scrollFeedUnderHeader(root.current, reduced ? 'auto' : 'smooth')
              })
            }
            className="flex min-w-0 flex-col items-center bg-transparent p-0 text-center"
            style={{ paddingTop: vars.space['3'], gap: vars.space['5'] }}
          >
            <span
              data-part="category-icon"
              className="block rounded-full"
              style={{
                width: box,
                height: box,
                padding: vars.size['1'],
                borderStyle: 'solid',
                borderColor: vars.supermarketCategories.selected,
                borderWidth: active ? vars.size['2'] : vars.size['0'],
              }}
            >
              <img src={item.image} alt="" className="block h-full w-full rounded-full object-cover" />
            </span>
            <span
              className={`${active ? 'type-header-12' : 'type-standard-12'} rounded-full whitespace-nowrap`}
              style={{
                paddingLeft: vars.space['5'],
                paddingRight: vars.space['5'],
                paddingTop: vars.space['1'],
                paddingBottom: vars.space['1'],
                color: active ? vars.color.text.inverse : vars.color.text.primary,
                backgroundColor: active ? vars.supermarketCategories.selected : undefined,
              }}
            >
              {item.name}
            </span>
          </OptionalPressable>
        )
      })}
    </div>
  )
}

export const supermarketCategoriesBlock = defineBlock({
  ...supermarketCategoriesDef,
  render: (props, ctx) => <SupermarketCategories {...props} onSelect={ctx.handler('select')} />,
})
