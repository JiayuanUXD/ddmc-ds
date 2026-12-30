import type { ReactNode } from 'react'
import type { Demo } from '@ddmc-ds/ui'
import { DeviceProvider } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { values, vars } from '@ddmc-ds/tokens'
import milkWide from '../../../../content/assets/quality-love/milk-wide.jpg'
import recipeImage from '../../../../content/assets/quality-love/recipe.png'
import { QualityProductCard, QualityProductRecommendation, QualityRecipeLink, QualityReviewBubble } from './QualityProductCard.js'
import { qualityProductCardContract, qualityProductCardProps, type QualityBubbleData } from './quality-product-card.contract.js'
import { qualityProductCardMeta } from './quality-product-card.meta.js'

const markers = componentMarkers(qualityProductCardMeta)

function example(name: string) {
  const variant = qualityProductCardContract.variants!.find(item => item.name === name)!
  return qualityProductCardProps.parse(variant.props)
}

function CardCanvas({ children, maxWidth }: { children: ReactNode; maxWidth?: string }) {
  return (
    <DeviceProvider size="content">
      <div className="flex justify-center bg-page p-9">
        <div className="w-full min-w-0" style={{ maxWidth }}>
          {children}
        </div>
      </div>
    </DeviceProvider>
  )
}

function CardPreview() {
  return (
    <CardCanvas>
      <QualityProductCard {...example('default')} image={milkWide} />
    </CardCanvas>
  )
}

const mainColorOptions = [
  { value: 'green', label: '绿色' },
  { value: 'cyan', label: '青色' },
  { value: 'yellow', label: '黄色' },
] as const

function RecommendationPreview() {
  const recommendation = example('recommendation').recommendation!
  return (
    <CardCanvas maxWidth={vars.qualityProductCard.referenceNarrowWidth}>
      <dl {...markers} data-theme="light" className="bg-card rounded-6 p-9 flex flex-col gap-12">
        {mainColorOptions.map(({ value, label }) => (
          <div key={value} className="flex flex-col gap-6">
            <dt className="type-standard-12 text-secondary">{label}</dt>
            <dd><QualityProductRecommendation {...recommendation} mainColor={value} /></dd>
          </div>
        ))}
      </dl>
    </CardCanvas>
  )
}

const shortReview = '“新鲜好喝，会回购”'
const longReview = '“这款四喜烤麸非常新鲜，味道非常鲜美，入味”'

const bubbleExamples = [
  { label: '短评 · 单行', kind: 'comment', text: shortReview },
  { label: '短评 · 两行', kind: 'comment', text: longReview },
  { label: 'AI 妙评 · 单行', kind: 'aiComment', text: shortReview },
  { label: 'AI 妙评 · 两行', kind: 'aiComment', text: longReview },
  { label: '好评率', kind: 'approval', text: '好评率超96%' },
  { label: '购买人数', kind: 'purchase', text: '超过17.2万人已购买' },
  { label: '销量飙升', kind: 'trending', text: '近期销量飙升超2倍' },
] as const satisfies readonly (QualityBubbleData & { label: string })[]

function BubblePreview() {
  return (
    <CardCanvas maxWidth={vars.qualityProductCard.referenceNarrowWidth}>
      <div {...markers} data-theme="light" className="bg-card rounded-6 p-9 flex flex-col gap-12">
        <p className="type-standard-12 text-secondary">气泡最大宽度 {values.qualityProductCard.commentWidth}</p>
        <dl className="flex flex-col gap-9">
          {bubbleExamples.map(({ label, ...bubble }) => (
            <div key={label} className="grid grid-cols-3 items-center gap-9">
              <dt className="type-standard-12 text-secondary">{label}</dt>
              <dd className="col-span-2 min-w-0"><QualityReviewBubble {...bubble} /></dd>
            </div>
          ))}
        </dl>
      </div>
    </CardCanvas>
  )
}

function RecipePreview() {
  const recipe = example('with-recipe').recipe!
  return (
    <CardCanvas>
      <div {...markers} data-theme="light"><QualityRecipeLink recipe={{ ...recipe, image: recipeImage }} /></div>
    </CardCanvas>
  )
}

export const demos: Demo[] = [
  { name: 'default', label: '基础商卡', render: () => <CardPreview /> },
  { name: 'recommendation', label: '推荐理由 · 三种主色', render: () => <RecommendationPreview /> },
  { name: 'bubble', label: '口碑气泡 · 类型与行数', render: () => <BubblePreview /> },
  { name: 'with-recipe', label: '菜谱下挂', render: () => <RecipePreview /> },
]
