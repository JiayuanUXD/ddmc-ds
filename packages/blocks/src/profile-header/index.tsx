import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Badge, Icon, ImageDim, LayerImg, OptionalPressable, StatusBar, TintedImg, withImageDim } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { profileHeaderDef } from './profile-header.contract.js'
import { GENDER_LAYER, YEARS_TEXT_INSET } from './assets/layers.js'
import accountIcon from './assets/icon-account.svg'
import bellIcon from './assets/icon-bell.svg'
import greenCardLogo from './assets/greencard-logo.svg'
import memberCardBg from './assets/member-card-bg.png'
import yearsBadgeBg from './assets/member-years-badge.svg'
import productEggs from './assets/product-eggs.jpg'
import productFreeVeg from './assets/product-free-veg.webp'
import productLettuce from './assets/product-lettuce.jpg'
import settingsIcon from './assets/icon-settings.svg'
import speechBubble from './assets/speech-bubble.svg'
import subcardDelivery from './assets/subcard-delivery.png'

// 接手 T9：「我的」页顶部通栏与会员栏（过期会员态，设计参考 Figma AJikPirZmrpaP59L6Gqhnn 12321:43156）。

/** 顶栏两层径向渐变：右上粉、左上绿，椭圆 300×220，60% 处分别淡到透明白 / 白 */
const GLOW_BACKGROUND = [
  `radial-gradient(ellipse ${vars.profileHeader.bgGlowWidth} ${vars.profileHeader.bgGlowHeight} at 100% 0%, ${vars.profileHeader.bgGlowPink} 0%, ${vars.profileHeader.bgGlowFade} 60%)`,
  `radial-gradient(ellipse ${vars.profileHeader.bgGlowWidth} ${vars.profileHeader.bgGlowHeight} at 0% 0%, ${vars.profileHeader.bgGlowGreen} 0%, ${vars.color.bg.card} 60%)`,
].join(', ')

/** 子卡标题：14px、字重 600、主文字色 */
const SUBCARD_TITLE: React.CSSProperties = {
  font: vars.profileHeader.subcardTitle,
  color: vars.color.text.primary,
  whiteSpace: 'nowrap',
}

/**
 * 子卡里与价格数字搭配的说明字：13px、会员价格色。子卡的会员价（5折、满69减30、¥0）都用 价格·会员 color.price.member：浅色与原来用的 会员·默认 同为
 * 会员绿 #218F47（像素不变）；设计负责人 2026-10-14 决定会员文字夜间对比度不低于 4.5:1，价格·会员夜间换成更浅的会员绿，会员·默认 不变
 */
const PRICE_UNIT: React.CSSProperties = { font: vars.profileHeader.subcardPriceUnit, color: vars.color.price.member }

/** 子卡商品图：60×60、圆角 12、灰底 */
function SubcardProduct({ src }: { src: string }) {
  return (
    <div
      className="overflow-hidden rounded-card shrink-0"
      style={{ width: vars.profileHeader.subcardProductSize, height: vars.profileHeader.subcardProductSize, backgroundColor: vars.color.bg.page }}
    >
      <img src={src} alt="" className="block h-full w-full object-cover" />
    </div>
  )
}

/** 绿卡会员日 / 免费领菜两张子卡共用的底：底部绿色渐变叠在白底上、圆角 12、裁切 */
const SUBCARD_BOX: React.CSSProperties = {
  minWidth: 0,
  height: '100%',
  background: `${vars.profileHeader.subcardBg}, ${vars.color.bg.card}`,
}

/** 会员卡三张子卡：过期会员态的固定内容，文字与图片写在楼层里 */
function MemberSubcards() {
  return (
    <div
      className="absolute flex"
      style={{ top: vars.profileHeader.subcardsTop, left: vars.space['9'], right: vars.space['9'], bottom: vars.space['9'], gap: vars.space['6'] }}
    >
      {/* 子卡 1：绿卡会员日，flex 2 */}
      <div className="relative overflow-hidden rounded-card" style={{ ...SUBCARD_BOX, flex: 2 }}>
        <div
          className="flex flex-nowrap items-end"
          style={{ gap: vars.space['3'], padding: `${vars.space['9']} ${vars.space['3']} 0 ${vars.space['9']}` }}
        >
          <span style={SUBCARD_TITLE}>绿卡会员日</span>
          <div
            className="flex shrink-0 items-center"
            style={{
              height: vars.size['16'],
              borderRadius: vars.radius['3'],
              padding: `0 ${vars.space['3']}`,
              backgroundColor: vars.profileHeader.subcardTagBg,
            }}
          >
            <span className="type-paragraph-11" style={{ color: vars.profileHeader.subcardTagColor }}>
              低价爆品
            </span>
          </div>
        </div>
        <div className="flex" style={{ paddingTop: vars.space['3'] }}>
          <div className="flex flex-1 flex-col items-center" style={{ gap: vars.space['2'] }}>
            <SubcardProduct src={productLettuce} />
            <div>
              <span className="type-price-14" style={{ color: vars.color.price.member }}>5</span>
              <span style={PRICE_UNIT}>折</span>
            </div>
          </div>
          <div className="flex flex-1 flex-col items-center" style={{ gap: vars.space['2'] }}>
            <SubcardProduct src={productEggs} />
            <div>
              <span style={PRICE_UNIT}>满</span>
              <span className="type-price-14" style={{ color: vars.color.price.member }}>69</span>
              <span style={PRICE_UNIT}>减</span>
              <span className="type-price-14" style={{ color: vars.color.price.member }}>30</span>
            </div>
          </div>
        </div>
      </div>

      {/* 子卡 2：免费领菜，flex 1 */}
      <div className="flex flex-col items-center overflow-hidden rounded-card" style={{ ...SUBCARD_BOX, flex: 1, paddingTop: vars.space['9'] }}>
        <span style={{ ...SUBCARD_TITLE, marginBottom: vars.space['3'] }}>免费领菜</span>
        <div style={{ marginBottom: vars.space['3'] }}>
          <SubcardProduct src={productFreeVeg} />
        </div>
        <div className="flex items-baseline" style={{ gap: vars.space['3'] }}>
          <span className="type-price-14" style={{ color: vars.color.price.member }}>¥0</span>
          <span className="type-standard-11 text-tertiary line-through">¥9.8</span>
        </div>
      </div>

      {/* 子卡 3：免配送费，底图拉伸铺满 */}
      <div className="relative overflow-hidden rounded-card" style={{ flex: 1, minWidth: 0, height: '100%' }}>
        <img src={subcardDelivery} alt="" className="absolute inset-0 block h-full w-full object-fill" />
        {/* 组件暗黑模式 D3：子卡底图是「背景图」，暗黑模式下叠 60% 黑（在底图之上、标题之下），浅色下不渲染 */}
        <ImageDim />
        <span className="absolute inset-x-0 text-center" style={{ ...SUBCARD_TITLE, top: vars.space['9'] }}>
          免配送费
        </span>
      </div>
    </div>
  )
}

export const profileHeaderBlock = defineBlock({
  ...profileHeaderDef,
  render: (props, ctx) => {
    const onAvatarPress = ctx.handler('avatarPress')
    const onSettingsPress = ctx.handler('settingsPress')
    const onNotificationPress = ctx.handler('notificationPress')
    const onMemberCardPress = ctx.handler('memberCardPress')

    const actionIcon: React.CSSProperties = {
      width: vars.profileHeader.actionIconSize,
      height: vars.profileHeader.actionIconSize,
      opacity: vars.profileHeader.actionIconOpacity,
    }

    return (
      <div className="relative">
        {/* 顶栏径向渐变背景层，高 290，覆盖到会员卡上部；在内容之下、不接收指针。
            组件暗黑模式 D3：光晕是「背景图」（夜间稿购物车页头同类光晕上叠了黑色），暗黑模式下叠 60% 黑，浅色下这一层全透明、像素不变 */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0"
          aria-hidden="true"
          style={{ height: vars.profileHeader.bgHeight, background: withImageDim(GLOW_BACKGROUND) }}
        />

        {/* 状态栏 59px，深色文字 */}
        <div className="relative">
          <StatusBar theme="dark" />
        </div>

        {/* 头像行：上 8、左右 15、下 12，两端对齐 */}
        <div
          className="relative flex items-center justify-between"
          style={{ padding: `${vars.space['8']} ${vars.space['15']} ${vars.space['12']}` }}
        >
          <OptionalPressable
            aria-label={`${props.nickname} 个人资料`}
            onPress={onAvatarPress && (() => onAvatarPress({ nickname: props.nickname }))}
            className="flex items-center text-left"
            style={{ gap: vars.space['9'] }}
          >
            {/* 头像 48 + 右下性别角标 14 */}
            <span className="relative block shrink-0" style={{ width: vars.profileHeader.avatarSize, height: vars.profileHeader.avatarSize }}>
              <img src={props.avatar} alt="" className="block h-full w-full rounded-full object-cover" />
              <LayerImg src={GENDER_LAYER.src} inset={GENDER_LAYER.inset} />
            </span>
            {/* 昵称行 + 账号行，撑满 48 高，上下内边距 3 */}
            <span
              className="flex flex-col justify-between"
              style={{ height: vars.profileHeader.avatarSize, paddingTop: vars.space['3'], paddingBottom: vars.space['3'] }}
            >
              <span className="flex items-center" style={{ gap: vars.space['6'] }}>
                <span className="type-header-18 text-primary whitespace-nowrap">{props.nickname}</span>
                {props.memberYears && (
                  <span className="relative block shrink-0">
                    <img src={yearsBadgeBg} alt="" className="block" />
                    <span
                      className="absolute flex items-center justify-center whitespace-nowrap text-tertiary"
                      style={{ inset: YEARS_TEXT_INSET, font: vars.profileHeader.yearsNumberText }}
                    >
                      {props.memberYears}
                      <span style={{ font: vars.profileHeader.yearsUnitText }}>年</span>
                    </span>
                  </span>
                )}
              </span>
              {props.phone && (
                <span className="flex items-center" style={{ gap: vars.space['3'] }}>
                  {/* 切图颜色画在图片里：夜间换成辅助图标色的单色图层（对照表 #808080 → #999999，组件暗黑模式 D4） */}
                  <TintedImg
                    src={accountIcon}
                    tint={vars.color.icon.tertiary}
                    alt=""
                    className="block shrink-0"
                    tintStyle={{ width: vars.profileHeader.accountIconSize, height: vars.profileHeader.accountIconSize }}
                  />
                  <span className="type-standard-12 text-tertiary">{props.phone}</span>
                </span>
              )}
            </span>
          </OptionalPressable>

          {/* 右：设置 22 + 通知 22（带角标），间距 15、底对齐 */}
          <div className="flex items-end" style={{ gap: vars.space['15'] }}>
            <OptionalPressable onPress={onSettingsPress} aria-label="设置" className="hit-area-min relative block text-center">
              {/* 设置、通知切图 #1A1A1A：夜间换成主要图标色的单色图层（对照表 #1A1A1A → #F9F9F9；「我的」页没有夜间稿，组件暗黑模式 D4） */}
              <TintedImg src={settingsIcon} tint={vars.color.icon.primary} alt="" className="block" style={actionIcon} />
            </OptionalPressable>
            <OptionalPressable onPress={onNotificationPress} aria-label="通知" className="hit-area-min relative block text-center" style={{ marginTop: vars.space['3'] }}>
              <TintedImg src={bellIcon} tint={vars.color.icon.primary} alt="" className="block" style={actionIcon} />
              {props.badge != null && (
                <span className="absolute top-0 flex" style={{ right: `calc(${vars.profileHeader.notificationBadgeOffset} * -1)` }}>
                  <Badge
                    type={props.badge.type ?? 'count'}
                    size="large"
                    bordered
                    count={props.badge.count}
                    max={props.badge.max}
                    showZero={props.badge.showZero}
                    text={props.badge.text}
                  />
                </span>
              )}
            </OptionalPressable>
          </div>
        </div>

        {/* 会员栏：外边距 9 9 0；卡片 180 高、圆角 12，底图拉伸铺满（圆角的做法见下） */}
        <div className="relative" style={{ margin: `${vars.space['9']} ${vars.space['9']} 0` }}>
          {/* 圆角裁切做在底图上，不在卡片上用 overflow-hidden：「立即开通」的 44px 纵向热区上沿要伸出卡片 2px（按钮上沿离卡片上沿 8px），
              卡片裁切会把它裁掉（CONVENTIONS §8.4）。卡片内容都在卡片范围内，视觉与卡片裁切圆角相同 */}
          <div className="relative rounded-card" style={{ height: vars.profileHeader.memberCardHeight }}>
            <img src={memberCardBg} alt="" className="pointer-events-none absolute inset-0 block h-full w-full rounded-card object-fill" />
            {/* 组件暗黑模式 D3：会员卡底图是「背景图」，暗黑模式下叠 60% 黑（在底图之上、卡片内容之下），浅色下不渲染 */}
            <ImageDim className="rounded-card" />

            {/* 顶部信息行：top 5、left 5、right 9，间距 6 */}
            <div
              className="absolute flex items-center"
              style={{ top: vars.space['5'], left: vars.space['5'], right: vars.space['9'], gap: vars.space['6'] }}
            >
              <img src={greenCardLogo} alt="绿卡会员" className="block shrink-0" />
              <span
                className="flex-1 min-w-0 truncate"
                style={{ font: vars.profileHeader.statusText, color: vars.profileHeader.statusColor }}
              >
                {props.memberStatus}
              </span>
              <OptionalPressable
                onPress={onMemberCardPress}
                className="hit-area-min-y relative inline-flex shrink-0 items-center text-center"
                style={{
                  height: vars.size['24'],
                  borderRadius: vars.radius.full,
                  background: vars.profileHeader.actionBg,
                  paddingLeft: vars.space['9'],
                  paddingRight: vars.space['6'],
                  gap: vars.space['2'],
                  color: vars.profileHeader.actionColor,
                }}
              >
                <span className="whitespace-nowrap" style={{ font: vars.profileHeader.actionText }}>
                  {props.memberActionText}
                </span>
                <Icon name="Right 2" size={12} />
              </OptionalPressable>
            </div>

            <MemberSubcards />{onMemberCardPress && <button aria-label="进入绿卡会员主页" className="absolute inset-0 z-10 w-full cursor-pointer" style={{zIndex:1}} onClick={()=>onMemberCardPress()}/> }
          </div>

          {/* 气泡：卡片右上方上移 13，在卡片之上（后渲染），不接收指针 */}
          {props.memberBubbleText && (
            <div className="pointer-events-none absolute right-0" style={{ top: `calc(${vars.profileHeader.bubbleOffset} * -1)` }}>
              <img src={speechBubble} alt="" className="block" />
              <span className="type-header-10 text-inverse absolute inset-x-0 text-center" style={{ top: vars.space['2'] }}>
                {props.memberBubbleText}
              </span>
            </div>
          )}
        </div>
      </div>
    )
  },
})

export default profileHeaderBlock
