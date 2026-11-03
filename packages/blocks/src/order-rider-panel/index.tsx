import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Badge, OptionalPressable, TintedImg } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import contactChat from './assets/contact-chat.png'
import contactPhone from './assets/contact-phone.png'
import riderAvatar from './assets/rider-avatar.png'
import safetyBadge from './assets/safety-badge.png'
import { orderRiderPanelDef } from './order-rider-panel.contract.js'

// 接手 T13：Figma AJikPirZmrpaP59L6Gqhnn 订单详情帧 25708:175995 的「小哥面板」实例 25708:176004（组件 10204:53878）。
// 外框：r=12（radius.card）裁切、纵向 gap −6（防疫头部与白色内容重叠 6）；页面边距在外包 div 上（P3-R15，「信息」25708:175996 pad 9 / gap 9）。
// 白色内容 I25708:176004;10204:53722：r=6（radius.6）、pad 9/15、gap 12；主行 10204:53723 两端对齐、gap 9：
//   左「骑手」10218:113774 gap 9：头像 40（10204:53724 切图，order-rider-panel.avatar-size）+「丁小咚」14/16/400 #1A1A1A（10204:53725）；
//   右「联系方式」10204:53726 gap 18：两列各 44×41（10204:53728/53733，纵向 gap 3）——图标 24（「其他icon」2922:18933 在线联系 / 2922:18949 电话联系，
//   图标库没有这两个，用 T10 导出的切图）+ 文字 11/14/400 #1A1A1A（10204:53730/53735）；在线联系右上角数字角标「2」（10204:53731，用 ui Badge）。
// 母版里的防疫头部 10204:53704（底 #F2FFF4，pad 9/12/15/12，gap 6：「安心配送切图」82×22 + 0.5×10 竖线 #B3E0B6，组间距 3；说明 13/18.2 #7DAD85）
// 与检测标签行 10204:53736（gap 9；标签底 #F2FFF4 r=3 pad 1.5/3 gap 1：Check 12 + 12/16.8 #2FB157）在帧实例里都是 visible=false，
// 按 Q9 取 B 只在传入 safetyNote / checkTags 时画出。

export const orderRiderPanelBlock = defineBlock({
  ...orderRiderPanelDef,
  render: (props, ctx) => {
    const onChatPress = ctx.handler('chatPress')
    const onCallPress = ctx.handler('callPress')
    const hasSafety = props.safetyNote != null
    const contacts = [
      { key: 'chat', label: '在线联系', icon: contactChat, onPress: onChatPress, badge: props.unreadCount },
      { key: 'call', label: '拨打电话', icon: contactPhone, onPress: onCallPress, badge: undefined },
    ]

    return (
      <div style={{ margin: `${vars.space['9']} ${vars.space['9']} 0` }}>
        <div className="flex flex-col overflow-hidden" style={{ borderRadius: vars.radius.card }}>
          {hasSafety && (
            <div
              className="flex items-center"
              style={{
                backgroundColor: vars.orderRiderPanel.safetyBg,
                padding: `${vars.space['9']} ${vars.space['12']} ${vars.space['15']}`,
                gap: vars.space['6'],
              }}
            >
              <span className="flex shrink-0 items-center" style={{ gap: vars.space['3'] }}>
                <img src={safetyBadge} alt="安心配送" className="block" style={{ height: vars.orderRiderPanel.safetyBadgeHeight }} />
                <span
                  data-part="safety-divider"
                  aria-hidden="true"
                  className="block"
                  style={{ width: vars.size['0-5'], height: vars.size['10'], backgroundColor: vars.orderRiderPanel.safetyDivider }}
                />
              </span>
              <span className="min-w-0 truncate" style={{ font: vars.orderRiderPanel.safetyTextFont, color: vars.orderRiderPanel.safetyText }}>
                {props.safetyNote}
              </span>
            </div>
          )}
          <div
            className="flex flex-col bg-card"
            style={{
              borderRadius: vars.radius['6'],
              padding: `${vars.space['9']} ${vars.space['15']}`,
              gap: vars.space['12'],
              ...(hasSafety ? { marginTop: `calc(${vars.space['6']} * -1)` } : {}),
            }}
          >
            <div className="flex items-center justify-between" style={{ gap: vars.space['9'] }}>
              <div className="flex min-w-0 items-center" style={{ gap: vars.space['9'] }}>
                <img
                  src={props.avatar ?? riderAvatar}
                  alt="骑手头像"
                  className="block shrink-0 rounded-full object-cover"
                  style={{ width: vars.orderRiderPanel.avatarSize, height: vars.orderRiderPanel.avatarSize }}
                />
                <span className="type-standard-14 text-primary truncate">{props.riderName}</span>
              </div>
              <div className="flex shrink-0 items-center" style={{ gap: vars.space['18'] }}>
                {contacts.map((c) => (
                  <OptionalPressable
                    key={c.key}
                    onPress={c.onPress && (() => c.onPress!())}
                    className="hit-area-min-y relative flex flex-col items-center cursor-pointer text-center"
                    style={{ width: vars.size['44'], gap: vars.space['3'] }}
                  >
                    <span className="relative block" style={{ width: vars.size['24'], height: vars.size['24'] }}>
                      {/* 切图 #1A1A1A：夜间换成主要图标色的单色图层（没有夜间稿，按对照表 #1A1A1A → #F9F9F9，组件暗黑模式 D4） */}
                      <TintedImg src={c.icon} tint={vars.color.icon.primary} alt="" className="block h-full w-full" />
                      {c.badge != null && c.badge > 0 && <Badge count={c.badge} bordered className="absolute top-0 left-16" />}
                    </span>
                    <span className="type-standard-11 text-primary whitespace-nowrap">{c.label}</span>
                  </OptionalPressable>
                ))}
              </div>
            </div>
            {props.checkTags && props.checkTags.length > 0 && (
              <div className="flex flex-wrap" style={{ gap: vars.space['9'] }}>
                {props.checkTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center"
                    style={{
                      backgroundColor: vars.orderRiderPanel.safetyBg,
                      borderRadius: vars.radius['3'],
                      padding: `${vars.orderRiderPanel.checkTagPaddingY} ${vars.space['3']}`,
                      gap: vars.space['1'],
                    }}
                  >
                    <span aria-hidden="true" className="flex shrink-0 items-center justify-center" style={{ width: vars.size['12'], height: vars.size['12'] }}>
                      <span className="block rounded-full" style={{ width: vars.size['9'], height: vars.size['9'], backgroundColor: vars.orderRiderPanel.checkDot }} />
                    </span>
                    <span className="type-paragraph-12" style={{ color: vars.orderRiderPanel.checkText }}>
                      {tag}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  },
})

export default orderRiderPanelBlock
