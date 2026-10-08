import { MemberBadge } from '@ddmc-ds/biz'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable, Tag } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { reviewAreaDef } from './review-area.contract.js'
import starIcon from './assets/star.svg'

export const reviewAreaBlock = defineBlock({
  ...reviewAreaDef,
  render: (props, ctx) => {
    const headerPress = ctx.handler('headerPress')
    const tagPress = ctx.handler('tagPress')
    const reviewPress = ctx.handler('reviewPress')
    const like = ctx.handler('like')
    const r = props.review

    return (
      <div
        style={{
          margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0`,
          background: vars.color.bg.card,
          borderRadius: vars.radius.card,
          padding: `${vars.space['18']} ${vars.space.card.padding} ${vars.space['12']}`,
          display: 'flex',
          flexDirection: 'column',
          gap: vars.space['12'],
        }}
      >
        {/* 标题行 */}
        <OptionalPressable
          onPress={headerPress}
          className="flex items-center cursor-pointer text-left"
          style={{ gap: vars.space['1'] }}
        >
          <div className="flex flex-1 min-w-0 items-baseline whitespace-nowrap" style={{ gap: vars.space['6'] }}>
            <span style={{ font: vars.text.header['16'], color: vars.color.text.primary }}>评价</span>
            <span style={{ font: vars.text.standard['12'], color: vars.color.text.secondary }}>({props.totalCount})</span>
          </div>
          <span
            className="flex items-center whitespace-nowrap"
            style={{ gap: vars.space['2'], color: vars.color.brand.default }}
          >
            <span style={{ font: vars.reviewArea.rateLabelText }}>近1个月好评率</span>
            <span style={{ font: vars.reviewArea.rateValueText, marginLeft: vars.space['3'] }}>{props.positiveRate}</span>
            <span className="flex" style={{ color: vars.color.text.tertiary }}>
              <Icon name="Right 2" size={12} />
            </span>
          </span>
        </OptionalPressable>

        {/* 评价分类标签（横向滚动） */}
        {props.tags.length > 0 && (
          <div
            className="scrollbar-none flex overflow-x-auto"
            style={{ gap: vars.space['9'], paddingTop: vars.space['3'] }}
          >
            {props.tags.map((t) => (
              <span key={t.label} className="shrink-0">
                <OptionalPressable
                  onPress={tagPress && (() => tagPress({ tag: t.label }))}
                  className="shrink-0 cursor-pointer text-center"
                >
                  <Tag variant="basic" color="neutral" size="28" pill>
                    <span>
                      {t.label} <span style={{ color: vars.color.text.secondary }}>{t.count}</span>
                    </span>
                  </Tag>
                </OptionalPressable>
              </span>
            ))}
          </div>
        )}

        {/* 单条精选评价卡片。接手 T4 修复轮 1（评审 I-1）：卡片里嵌着点赞按钮，点赞的 click 与 Enter 的 keydown 都会冒泡到卡片，
            原来一次点赞会同时发出 like 和 reviewPress（键盘还会多发一次）。卡片只处理落在自己身上的激活：click 的目标最近的
            按钮语义祖先得是卡片本身，keydown 得发生在卡片自己身上（焦点在卡片上） */}
        <div
          role={reviewPress ? 'button' : undefined}
          tabIndex={reviewPress ? 0 : undefined}
          onClick={
            reviewPress
              ? (e) => {
                  if ((e.target as Element).closest('button, [role="button"]') === e.currentTarget) reviewPress({ nickname: r.nickname })
                }
              : undefined
          }
          onKeyDown={
            reviewPress
              ? (e) => {
                  if (e.key === 'Enter' && e.target === e.currentTarget) reviewPress({ nickname: r.nickname })
                }
              : undefined
          }
          className={['flex flex-col', reviewPress ? 'cursor-pointer' : ''].filter(Boolean).join(' ')}
          style={{
            borderRadius: vars.radius.card,
            padding: `${vars.space['9']} ${vars.space['9']} 0`,
            gap: vars.space['12'],
            backgroundImage: vars.reviewArea.reviewCardFadeGradient,
          }}
        >
          {/* 用户信息与评星 */}
          <div className="flex items-center" style={{ gap: vars.space['9'] }}>
            <img
              src={r.avatar}
              alt=""
              style={{
                width: vars.size['32'],
                height: vars.size['32'],
                borderRadius: vars.radius.full,
                flexShrink: 0,
                objectFit: 'cover',
              }}
            />
            <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['3'] }}>
              <div className="flex items-center" style={{ gap: vars.space['6'] }}>
                <span
                  className="truncate whitespace-nowrap"
                  style={{
                    font: vars.text.header['14'],
                    color: vars.color.text.primary,
                  }}
                >
                  {r.nickname}
                </span>
                {r.memberYears && <MemberBadge level={r.memberYears} />}
              </div>
              <div className="flex items-center" style={{ gap: vars.space['6'], height: vars.size['15'] }}>
                <span aria-label={`${r.stars}星`} className="flex shrink-0" style={{ gap: vars.reviewArea.starGap }}>
                  {Array.from({ length: 5 }, (_, i) =>
                    i < Math.round(r.stars) ? (
                      <img
                        key={i}
                        data-star=""
                        src={starIcon}
                        alt=""
                        style={{ width: vars.size['10'], height: vars.size['10'] }}
                      />
                    ) : (
                      <img
                        key={i}
                        src={starIcon}
                        alt=""
                        style={{
                          width: vars.size['10'],
                          height: vars.size['10'],
                          filter: 'grayscale(1)',
                          opacity: vars.reviewArea.starEmptyOpacity,
                        }}
                      />
                    ),
                  )}
                </span>
                {r.tags.map((t) =>
                  t.style === 'green' ? (
                    <Tag key={t.label} variant="basic" color="green" size="14">
                      {t.label}
                    </Tag>
                  ) : (
                    <span
                      key={t.label}
                      className="whitespace-nowrap"
                      style={{
                        padding: `${vars.space['1']} ${vars.space['3']}`,
                        borderRadius: vars.radius['3'],
                        font: vars.text.standard['10'],
                        background: vars.reviewArea.orangeTagBg,
                        color: vars.reviewArea.orangeTagText,
                      }}
                    >
                      {t.label}
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>

          {/* 评价内容与晒图 */}
          <div className="flex flex-col" style={{ gap: vars.space['8'] }}>
            <p
              style={{
                margin: 0,
                font: vars.text.paragraph['14Loose'],
                color: vars.color.text.primary,
                textAlign: 'justify',
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {r.content}
            </p>
            {r.images.length > 0 && (
              <div className="grid grid-cols-4" style={{ gap: vars.space['6'] }}>
                {r.images.slice(0, 4).map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt=""
                    className="block w-full"
                    style={{
                      aspectRatio: '1 / 1',
                      objectFit: 'cover',
                      borderRadius: vars.radius['6'],
                    }}
                  />
                ))}
              </div>
            )}
            <div className="flex items-end" style={{ gap: vars.space['3'] }}>
              <div
                className="flex flex-1 min-w-0 items-center"
                style={{
                  gap: vars.space['10'],
                  paddingBottom: vars.space['2'],
                  font: vars.text.standard['12'],
                }}
              >
                <span className="flex-1 min-w-0" style={{ color: vars.color.text.secondary }}>
                  {r.date}
                  {r.location ? ` 来自${r.location}` : ''}
                </span>
                <span className="whitespace-nowrap" style={{ color: vars.color.text.primary }}>
                  {r.likes}
                </span>
              </div>
              <span className="flex shrink-0" style={{ color: vars.color.text.primary }}>
                <OptionalPressable
                  aria-label="点赞"
                  onPress={like && (() => like({ nickname: r.nickname }))}
                  className="hit-area-min relative flex items-center justify-center cursor-pointer text-center"
                >
                  <Icon name="like" size={24} />
                </OptionalPressable>
              </span>
            </div>
          </div>
        </div>
      </div>
    )
  },
})

export default reviewAreaBlock
