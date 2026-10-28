import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { NoticeBar } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { pageNoticeDef } from './page-notice.contract.js'

// 接手 T12：Figma AJikPirZmrpaP59L6Gqhnn 提单页帧 25720:188895 的「通知条」25720:188906（372×34，在内容列 Frame 59 25720:188897 里，
// 列的左右内边距 9、项间距 9）。外包 div 负责页面边距（P3-R15）：左右与上方 space.page.gutter；通知条本身的视觉全部交给 ui NoticeBar。

export const pageNoticeBlock = defineBlock({
  ...pageNoticeDef,
  render: (props, ctx) => {
    if (!props.visible) return null
    const onClosePress = ctx.handler('closePress')
    const onActionPress = ctx.handler('actionPress')
    return (
      <div style={{ margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0` }}>
        <NoticeBar
          type={props.type}
          layout={props.layout}
          text={props.text}
          iconName={props.iconName as React.ComponentProps<typeof NoticeBar>['iconName']}
          imageSrc={props.imageSrc}
          actionText={props.actionText}
          closable={props.closable}
          closeAriaLabel={props.closeAriaLabel}
          onClose={onClosePress && (() => onClosePress())}
          onActionPress={onActionPress && (() => onActionPress())}
        />
      </div>
    )
  },
})

export default pageNoticeBlock
