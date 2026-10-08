import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, SelectButtonOption } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import greenCardLogo from './assets/green-card-logo.png'
import { checkoutMemberCardDef } from './checkout-member-card.contract.js'

// 接手 T12：Figma AJikPirZmrpaP59L6Gqhnn 提单页帧 25720:188895 的「绿卡会员」25720:188930（372×76）。外包 div 负责页面边距（P3-R15）。
// 卡片：r=12（radius.card）；渐变底 checkout-member-card.bg（#FFFFFF 18% → #EFFFF1，换算见变量描述）；两层 1px 内侧描边
// #158237@0.75（上，stroke-top）、#3CB963@0.1（下，stroke-bottom），用两层 inset box-shadow 画；pad 1/0/0/1（layout V gap 11，只有一个子项）。
// 「信息」25720:188931 362×75：右边距 372 − 1 − 362 = 9、下内边距 12、gap 6：
//   左上角条 25720:188932：152×20、圆角 12/0/12/0、底 #FFF2DB（badge-bg）、右内边距 6；绿卡 logo 切图 38×20（25720:188933，logo-width）+
//   「续费绿卡会员享优惠」12/14/500（badge-label）#018751（badge-text）。
//   Frame 42466 25720:188937：左内边距 8、gap 3：
//     顶 25720:188938 两端对齐、gap 24（主文案与右侧的最小间距）：主文案 14/18/400 #1A1A1A（type-paragraph-14）｜右 gap 3：「¥299/年」14/16/500（type-header-14）+
//     划线价 12/14/400 #889A8E 删除线（muted-text）+ 选择器 24（组件 3434:42368 选中：18 圆 #00B740 + 白勾 → ui SelectButtonOption 多选），
//     选择器在 18 高的行里上下各伸出 3（at y=-3），用 -my-3 让行高仍是 18。
//     说明 25720:188945：11/14/400 #889A8E，「39.99元」#FF3133（25720:188946 的分段色；基础色 #823D00 被分段色整段覆盖，不显示）+
//     Question circle 16 描边 #889A8E（25720:188947）。问号没有去向设计，不做成控件。
// 外框 76 = 1 + 20 + 6 + (18 + 3 + 16) + 12。

function highlightText(text: string, highlight: string | undefined) {
  if (!highlight) return text
  const at = text.indexOf(highlight)
  if (at < 0) return text
  return (
    <>
      {text.slice(0, at)}
      <span className="text-status-error">{highlight}</span>
      {text.slice(at + highlight.length)}
    </>
  )
}

export const checkoutMemberCardBlock = defineBlock({
  ...checkoutMemberCardDef,
  render: (props, ctx) => {
    const onCheckChange = ctx.handler('checkChange')
    const muted = { color: vars.checkoutMemberCard.mutedText }

    return (
      <div style={{ margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0` }}>
        <div
          className="flex flex-col"
          style={{
            borderRadius: vars.radius.card,
            backgroundImage: vars.checkoutMemberCard.bg,
            boxShadow: `inset 0 0 0 ${vars.size['1']} ${vars.checkoutMemberCard.strokeTop}, inset 0 0 0 ${vars.size['1']} ${vars.checkoutMemberCard.strokeBottom}`,
            paddingTop: vars.space['1'],
            paddingLeft: vars.space['1'],
            paddingRight: vars.space['9'],
            paddingBottom: vars.space['12'],
            gap: vars.space['6'],
          }}
        >
          <span
            className="flex self-start items-center"
            style={{
              height: vars.size['20'],
              paddingRight: vars.space['6'],
              backgroundColor: vars.checkoutMemberCard.badgeBg,
              borderTopLeftRadius: vars.radius.card,
              borderBottomRightRadius: vars.radius.card,
            }}
          >
            <img src={greenCardLogo} alt="绿卡" className="block shrink-0" style={{ width: vars.checkoutMemberCard.logoWidth, height: vars.size['20'] }} />
            <span style={{ font: vars.checkoutMemberCard.badgeLabel, color: vars.checkoutMemberCard.badgeText }}>
              {props.badgeText}
            </span>
          </span>

          <div className="flex flex-col" style={{ paddingLeft: vars.space['8'], gap: vars.space['3'] }}>
            <div className="flex items-center justify-between" style={{ gap: vars.space['24'] }}>
              <span className="type-paragraph-14 text-primary min-w-0 truncate">{props.title}</span>
              <span className="flex shrink-0 items-center" style={{ gap: vars.space['3'] }}>
                <span className="flex items-center">
                  <span className="type-header-14 text-primary whitespace-nowrap">{props.price}</span>
                  {props.originalPrice && (
                    <span className="type-standard-12 line-through whitespace-nowrap" style={muted}>
                      {props.originalPrice}
                    </span>
                  )}
                </span>
                <span className="-my-3 flex">
                  <SelectButtonOption
                    selectionMode="multiple"
                    state={props.checked ? 'selected' : 'unselected'}
                    aria-label={props.checkLabel}
                    onPress={onCheckChange && (() => onCheckChange({ checked: !props.checked }))}
                  />
                </span>
              </span>
            </div>
            {props.note && (
              <span className="flex items-center">
                <span className="type-standard-11" style={muted}>
                  {highlightText(props.note, props.noteHighlight)}
                </span>
                <span className="flex" style={muted}>
                  <Icon name="Question circle" size={16} />
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
    )
  },
})

export default checkoutMemberCardBlock
