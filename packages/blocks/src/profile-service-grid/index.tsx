import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { profileServiceGridDef } from './profile-service-grid.contract.js'

// 接手 T9：按 ddds src/dev/pages/我的.tsx 服务栏（:470-488）还原。每处取值后面的「:行」都指这个文件。
export const profileServiceGridBlock = defineBlock({
  ...profileServiceGridDef,
  render: (props, ctx) => {
    const onItemPress = ctx.handler('itemPress')
    const iconBox: React.CSSProperties = { width: vars.profileServiceGrid.iconBoxSize, height: vars.profileServiceGrid.iconBoxSize }

    return (
      // 卡片：外边距 9 9 0、白底、圆角 12、内边距 9 1 15（:471）；每行 5 项等分，行距 12（:472-473）
      <div
        className="grid grid-cols-5 rounded-card bg-card"
        style={{
          margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0`,
          padding: `${vars.space['9']} ${vars.space['1']} ${vars.space['15']}`,
          rowGap: vars.space['12'],
        }}
      >
        {props.items.map((item) => (
          <OptionalPressable
            key={item.id}
            onPress={onItemPress && (() => onItemPress({ id: item.id, label: item.label }))}
            className="flex flex-col items-center text-center"
          >
            {/* 40×40 图标容器，图片按素材原尺寸居中、不超出容器（:476-479） */}
            <span className="flex items-center justify-center" style={iconBox}>
              <img src={item.image} alt="" className="block" style={{ maxWidth: '100%', maxHeight: '100%' }} />
            </span>
            {/* 文字宽 71、12/16、居中（:480-483） */}
            <span className="type-paragraph-12 text-primary block text-center" style={{ width: vars.profileServiceGrid.labelWidth }}>
              {item.label}
            </span>
          </OptionalPressable>
        ))}
      </div>
    )
  },
})

export default profileServiceGridBlock
