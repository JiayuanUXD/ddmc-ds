import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { faqDef } from './faq.contract.js'

function FaqTag({ label, bg }: { label: string; bg: string }) {
  return (
    <span
      className="flex items-center justify-center shrink-0"
      style={{
        width: vars.size['16'],
        height: vars.size['16'],
        borderRadius: vars.radius['4'],
        background: bg,
        font: vars.text.header['10'],
        color: vars.color.text.inverse,
      }}
    >
      {label}
    </span>
  )
}

export const faqBlock = defineBlock({
  ...faqDef,
  render: (props, ctx) => {
    const press = ctx.handler('press')

    // 接手 T2 修复轮 1（评审 I-1；同 promo-bar/index.tsx 的 fix round 1 #1，裁决 P3-R15）：页面边距不能写在 OptionalPressable 自己身上——
    // 绑定了 press 时它渲染成原生 <button>，内容一短就收缩到内容宽度，而 ddds 常见问题是块级 <div role="button">，整宽减左右页边距
    // （~/App/ddds/src/blocks/常见问题/index.tsx:25-26 `margin: '9px 9px 0'`）。外层纯布局 <div> 负责页面边距，OptionalPressable 自己 w-full 撑满；
    // text-left：<button> 默认文字居中，回答文字会跟着居中，ddds 同文件第 41 行的回答 <p> 在块级 <div> 里默认靠左。
    return (
      <div style={{ margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0` }}>
        <OptionalPressable
          onPress={press}
          className="flex w-full flex-col cursor-pointer overflow-hidden text-left"
          style={{
            background: vars.color.bg.card,
            borderRadius: vars.radius.card,
            padding: `${vars.space['18']} ${vars.space.card.padding} ${vars.space['12']}`,
            gap: vars.space['12'],
          }}
        >
          {/* 标题栏 */}
          <div className="flex items-center">
            <div className="flex flex-1 min-w-0 items-baseline whitespace-nowrap" style={{ gap: vars.space['4'] }}>
              <span style={{ font: vars.text.header['16'], color: vars.color.text.primary }}>常见问题</span>
              <span style={{ font: vars.text.standard['12'], color: vars.color.text.secondary }}>({props.totalCount})</span>
            </div>
            <span className="flex" style={{ color: vars.color.text.tertiary }}>
              <Icon name="Right 2" size={12} />
            </span>
          </div>

          {/* 问答卡片 */}
          <div
            className="flex flex-col"
            style={{
              background: vars.faq.cardBg,
              borderRadius: vars.radius.card,
              padding: `${vars.space['12']} ${vars.space.card.padding}`,
              gap: vars.space['3'],
            }}
          >
            {/* 问 */}
            <div className="flex items-center" style={{ gap: vars.space['6'] }}>
              <FaqTag label="问" bg={vars.faq.questionTagBg} />
              <span
                className="flex flex-1 min-w-0 items-center"
                style={{
                  font: vars.text.header['14'],
                  color: vars.color.text.primary,
                }}
              >
                {props.faq.question}
              </span>
            </div>

            {/* 答 */}
            <div className="flex items-start" style={{ gap: vars.space['6'] }}>
              <span className="flex shrink-0" style={{ paddingTop: vars.faq.answerTagPaddingY, paddingBottom: vars.faq.answerTagPaddingY }}>
                <FaqTag label="答" bg={vars.faq.answerTagBg} />
              </span>
              <p
                className="flex-1 min-w-0"
                style={{
                  margin: 0,
                  font: vars.text.paragraph['14Loose'],
                  color: vars.color.text.secondary,
                }}
              >
                {props.faq.answer}
              </p>
            </div>
          </div>
        </OptionalPressable>
      </div>
    )
  },
})

export default faqBlock
