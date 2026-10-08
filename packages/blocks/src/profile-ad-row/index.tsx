import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { profileAdRowDef } from './profile-ad-row.contract.js'

// 接手 T9 新建：按 ddds src/dev/pages/我的.tsx 广告位（:446-467）还原。每处取值后面的「:行」都指这个文件。
export const profileAdRowBlock = defineBlock({
  ...profileAdRowDef,
  render: (props, ctx) => {
    const onItemPress = ctx.handler('itemPress')
    const iconBox: React.CSSProperties = { width: vars.profileAdRow.iconBoxSize, height: vars.profileAdRow.iconBoxSize }
    const dotHalf: React.CSSProperties = { width: vars.size['9'] }

    return (
      // 卡片：外边距 9 9 0、白底、圆角 12、上内边距 9（:447）
      <div className="rounded-card bg-card" style={{ margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0`, paddingTop: vars.space['9'] }}>
        <div className="flex">
          {props.items.map((item) => (
            <OptionalPressable
              key={item.key}
              onPress={onItemPress && (() => onItemPress({ key: item.key, label: item.label }))}
              className="flex flex-1 flex-col items-center text-center"
            >
              {/* 40×40 图标容器，图片按素材原尺寸居中、不超出容器（:451-455） */}
              <span className="flex items-center justify-center" style={iconBox}>
                <img src={item.image} alt="" className="block" style={{ maxWidth: '100%', maxHeight: '100%' }} />
              </span>
              <span className="type-paragraph-12 text-primary">{item.label}</span>
            </OptionalPressable>
          ))}
        </div>
        {/* 导航点：上下 8；18×3、圆角 1.5，左半品牌绿、右半浅绿（:460-466），固定装饰 */}
        <div className="flex justify-center" aria-hidden="true" style={{ paddingTop: vars.space['8'], paddingBottom: vars.space['8'] }}>
          <div className="flex overflow-hidden" style={{ width: vars.size['18'], height: vars.size['3'], borderRadius: vars.radius['1-5'] }}>
            <div style={{ ...dotHalf, backgroundColor: vars.color.bg.brand }} />
            <div style={{ ...dotHalf, backgroundColor: vars.profileAdRow.indicatorTrack }} />
          </div>
        </div>
      </div>
    )
  },
})

export default profileAdRowBlock
