import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { reviewFeedListDef } from './review-feed-list.contract.js'

const STAR_INDICES = [0, 1, 2, 3, 4] as const

export const reviewFeedListBlock = defineBlock({
  ...reviewFeedListDef,
  render: (props, ctx) => {
    const onLikePress = ctx.handler('likePress')

    const filtered = props.reviews.filter((item) => {
      if (props.activeFilter === 'with-photo') return item.photos.length > 0
      if (props.activeFilter === 'good') return item.stars >= 4
      return true
    })

    return (
      <div
        className="flex flex-col bg-page"
        style={{
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
          paddingTop: vars.space['9'],
          paddingBottom: vars.space['16'],
          gap: vars.space['9'],
        }}
      >
        {filtered.map((review) => {
          const isLiked = review.liked || review.id === props.likedId
          return (
            <div
              key={review.id}
              className="relative bg-card flex flex-col"
              style={{
                borderRadius: vars.radius.card,
                padding: vars.space['12'],
                gap: vars.space['8'],
              }}
            >
              <div className="flex items-start justify-between" style={{ gap: vars.space['8'] }}>
                <div className="flex items-start min-w-0 flex-1" style={{ gap: vars.space['8'] }}>
                  <img
                    src={review.avatar}
                    alt={review.userName}
                    className="shrink-0 object-cover"
                    style={{
                      width: vars.size['32'],
                      height: vars.size['32'],
                      borderRadius: vars.radius.full,
                    }}
                  />

                  <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['4'] }}>
                    <div className="flex items-center flex-wrap" style={{ gap: vars.space['6'] }}>
                      <span className="type-header-14 text-primary">{review.userName}</span>
                      {review.isVip && <Icon name="Vip" size={16} className="text-brand shrink-0" />}
                      {review.tenureTag && (
                        <span
                          className="type-standard-10"
                          style={{
                            backgroundColor: vars.reviewArea.orangeTagBg,
                            color: vars.reviewArea.orangeTagText,
                            borderRadius: vars.radius['3'],
                            paddingLeft: vars.space['4'],
                            paddingRight: vars.space['4'],
                            paddingTop: vars.space['1'],
                            paddingBottom: vars.space['1'],
                          }}
                        >
                          {review.tenureTag}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center flex-wrap" style={{ gap: vars.space['6'] }}>
                      <div className="flex items-center" style={{ gap: vars.space['2'] }}>
                        {STAR_INDICES.map((idx) => (
                          <span
                            key={idx}
                            className="inline-flex shrink-0"
                            style={{
                              color: idx < review.stars ? vars.color.status.warning : vars.color.text.disabled,
                            }}
                          >
                            <Icon name="Star" size={12} />
                          </span>
                        ))}
                      </div>

                      {review.repurchaseTag && (
                        <span
                          className="type-standard-10 text-brand bg-brand-subtle"
                          style={{
                            borderRadius: vars.radius['3'],
                            paddingLeft: vars.space['4'],
                            paddingRight: vars.space['4'],
                            paddingTop: vars.space['1'],
                            paddingBottom: vars.space['1'],
                          }}
                        >
                          {review.repurchaseTag}
                        </span>
                      )}

                      {review.tasterTag && (
                        <span
                          className="type-standard-10"
                          style={{
                            backgroundColor: vars.reviewArea.orangeTagBg,
                            color: vars.reviewArea.orangeTagText,
                            borderRadius: vars.radius['3'],
                            paddingLeft: vars.space['4'],
                            paddingRight: vars.space['4'],
                            paddingTop: vars.space['1'],
                            paddingBottom: vars.space['1'],
                          }}
                        >
                          {review.tasterTag}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end shrink-0" style={{ gap: vars.space['4'] }}>
                  <span className="type-standard-11 text-tertiary">{review.date}</span>
                  {review.isQuality && (
                    <span
                      className="type-standard-10 text-price"
                      style={{
                        border: `${vars.size['1']} solid ${vars.color.status.errorBorder}`,
                        backgroundColor: vars.color.status.errorSubtle,
                        borderRadius: vars.radius.full,
                        paddingLeft: vars.space['6'],
                        paddingRight: vars.space['6'],
                        paddingTop: vars.space['1'],
                        paddingBottom: vars.space['1'],
                      }}
                    >
                      优质评价
                    </span>
                  )}
                </div>
              </div>

              {review.dimensions.length > 0 && (
                <div className="flex items-center flex-wrap" style={{ gap: vars.space['14'] }}>
                  {review.dimensions.map((dim) => (
                    <span key={dim.label} className="type-standard-12 text-tertiary">
                      {`${dim.label}：`}
                      <span className="text-primary">{dim.value}</span>
                    </span>
                  ))}
                </div>
              )}

              <p className="type-paragraph-14 text-primary m-0">{review.content}</p>

              {review.photos.length > 0 && (
                <div className="grid grid-cols-3" style={{ gap: vars.space['6'] }}>
                  {review.photos.map((photo, idx) => (
                    <img
                      key={`${review.id}-p-${idx}`}
                      src={photo}
                      alt={`${review.userName}的晒图${idx + 1}`}
                      className="w-full aspect-square object-cover bg-page"
                      style={{ borderRadius: vars.radius['6'] }}
                    />
                  ))}
                </div>
              )}

              {review.replyText && (
                <div
                  className="bg-page flex flex-col"
                  style={{
                    borderRadius: vars.radius['8'],
                    padding: vars.space['10'],
                    gap: vars.space['4'],
                  }}
                >
                  <p className="type-paragraph-12 text-secondary m-0">{review.replyText}</p>
                  {review.replyTime && (
                    <span className="type-standard-11 text-tertiary">{review.replyTime}</span>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end">
                <OptionalPressable
                  onPress={onLikePress && (() => onLikePress({ id: review.id }))}
                  className="hit-area-min-s relative flex items-center justify-center text-center cursor-pointer"
                  style={{ gap: vars.space['4'] }}
                >
                  <span className="type-standard-12 text-secondary">
                    {isLiked && review.likeText === '抢首赞' ? '1' : review.likeText}
                  </span>
                  <span
                    className="inline-flex shrink-0"
                    style={{
                      color: isLiked ? vars.color.status.warning : vars.color.icon.secondary,
                    }}
                  >
                    <Icon name={isLiked ? 'like-filled' : 'like'} size={16} />
                  </span>
                </OptionalPressable>
              </div>
            </div>
          )
        })}
      </div>
    )
  },
})

export default reviewFeedListBlock
