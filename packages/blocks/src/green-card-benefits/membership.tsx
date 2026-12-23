import { BoostSheet, boostOffers } from './boost-sheet.js'
import './day.css'
import React, { useState } from 'react'
import type { z } from 'zod'
import { Price, RankBanner, couponExpandArrow } from '@ddmc-ds/biz'
import { vars } from '@ddmc-ds/tokens'
import { Sheet, showToast, CartButton, Icon, OptionalPressable } from '@ddmc-ds/ui'
import type { BlockContext } from '../define.js'
import type { greenCardBenefitsDef, greenCardBenefitsProps } from './green-card-benefits.contract.js'

type Benefits = z.infer<typeof greenCardBenefitsProps>
type Context = BlockContext<NonNullable<typeof greenCardBenefitsDef.events>>
type Product = Benefits['vipProducts'][number]
type PickItem = Benefits['freePicks'][number]
type ItemPress = (item: { id: string }) => void

// Sheet / BoostSheet 都要拿 document.body 当挂载回退（useDeviceContainer），服务端渲染时没有
// document——和 green-card-tab-bar/index.tsx 同一处写法，SSR 阶段不挂浮层，客户端行为不变
const canUseDom = typeof document !== 'undefined'

const panel = {
  padding: vars.space['9'],
  paddingTop: vars.space['16'],
  borderRadius: vars.radius['16'],
  gap: vars.space['12'],
}
const goldButton = {
  background: vars.couponCard.memberButtonBg,
  color: vars.profileHeader.actionColor,
  borderRadius: vars.radius.full,
}
// 已领取：底色退成页面灰、文字转三级色，只作状态呈现，不再是可点的金色按钮（与 coupon-list 的「已领取」一致）
const claimedButton = {
  background: vars.color.bg.page,
  color: vars.color.text.tertiary,
}
const rail = {
  gap: vars.space['6'],
  scrollbarWidth: 'none' as const,
  overflowX: 'auto' as const,
}

function Heading({ title, sub, children }: { title: string; sub: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-baseline" style={{ paddingInline: vars.space['3'], gap: vars.space['6'] }}>
      <h2 className="type-header-16 text-primary shrink-0">{title}</h2>
      <span className="type-standard-12 text-tertiary truncate">{sub}</span>
      {children}
    </div>
  )
}

function ProductPrice({ item, onAdd, featured }: { item: Product; onAdd?: ItemPress; featured?: boolean }) {
  return (
    <div className="flex items-center justify-between mt-auto">
      <Price
        size={featured ? 'card' : 'compact'}
        layout={featured ? 'inline' : 'stacked'}
        tone="member"
        value={item.memberPrice}
        unit="/份"
        regularPrice={item.originPrice}
      />
      <CartButton
        size="large"
        badge={item.count ? { count: item.count } : undefined}
        onPress={onAdd && (() => onAdd({ id: item.id }))}
      />
    </div>
  )
}

function ChilledTag({ featured = false }: { featured?: boolean }) {
  return (
    <span
      className="absolute flex items-center justify-center type-header-10 text-inverse"
      style={{
        right: featured ? 0 : vars.space['6'],
        top: featured ? 0 : vars.space['6'],
        height: vars.size['15'],
        background: vars.orderItemCorridor.temperatureTagGradient,
        borderRadius: vars.radius['3'],
        paddingInline: vars.space['3'],
      }}
    >
      冷鲜
    </span>
  )
}

export function MemberPrices({ data, ctx }: { data: Benefits; ctx: Context }) {
  const { featured, vipProducts } = data
  const expired = data.membership === 'expired'
  const onAdd = ctx.handler('productAdd')
  return (
    <section data-benefit="price" className="bg-card flex flex-col" style={{ ...panel, gap: vars.space['6'] }}>
      <Heading title="绿卡专享价" sub="会员甄选，好物超值" />
      <div
        className="relative flex flex-col"
        style={{
          background: expired
            ? undefined
            : `linear-gradient(125deg, ${vars.couponCard.memberBorder}, transparent), ${vars.couponCard.memberBg}`,
          borderRadius: vars.radius.card,
          marginTop: vars.space['10'],
          padding: vars.space['6'],
          gap: vars.space['6'],
        }}
      >
        {!expired && (
          <div
            className="bg-card flex items-center"
            style={{ padding: vars.space['6'], borderRadius: vars.radius['9'], gap: vars.space['9'] }}
          >
            <span
              className="absolute left-0 flex items-center justify-center"
              style={{
                top: `calc(-1 * ${vars.space['3']})`,
                height: `calc(${vars.size['20']} + ${vars.size['2']})`,
                paddingInline: vars.space['8'],
                borderTopLeftRadius: vars.radius['9'],
                borderBottomRightRadius: vars.radius['9'],
                background: `linear-gradient(35deg, transparent 30%, ${vars.couponCard.memberBorder}), ${vars.couponCard.memberButtonBg}`,
                color: vars.couponCard.memberAccent,
                font: vars.dingdongFeatures.tileLabelText,
                letterSpacing: vars.space['1'],
              }}
            >
              为您精选
              <span
                aria-hidden
                className="absolute top-0 left-full"
                style={{
                  width: vars.size['4'],
                  height: vars.size['4'],
                  background: vars.color.member.gold,
                  clipPath: 'polygon(0 0, 100% 100%, 0 100%)',
                }}
              />
            </span>
            <div className="relative" style={{ width: '30%' }}>
              {/* 原商品切图右上角自带低分辨率冷鲜字样，仅避开该区域。 */}
              <img
                src={featured.image}
                alt=""
                className="w-full object-contain"
                style={{
                  clipPath: featured.chilled ? 'polygon(0 0, 70% 0, 70% 15%, 100% 15%, 100% 100%, 0 100%)' : undefined,
                }}
              />
              {featured.chilled && <ChilledTag featured />}
            </div>
            <div
              className="flex-1 flex flex-col min-w-0"
              style={{ gap: vars.space['3'], paddingBlock: vars.space['4'] }}
            >
              <div className="type-header-14 text-primary line-clamp-2">
                <span
                  className="inline-flex items-center justify-center type-header-10 text-inverse"
                  style={{
                    background: vars.color.status.error,
                    borderRadius: vars.radius['3'],
                    height: vars.size['14'],
                    paddingInline: vars.space['3'],
                    marginRight: vars.space['2'],
                    verticalAlign: 'middle',
                    position: 'relative',
                    top: `calc(-1 * ${vars.space['1']})`,
                  }}
                >
                  新品
                </span>
                {featured.title}
              </div>
              <span className="type-standard-11 text-brand truncate">{featured.tag}</span>
              <span className="type-standard-11" style={{ color: vars.productCard.orderCountText }}>
                2.1万人已下单
              </span>
              <ProductPrice item={featured} featured onAdd={onAdd} />
              <RankBanner
                text={
                  <>
                    宝妈严选人气榜第<span className="text-price">1</span>名
                  </>
                }
              />
            </div>
          </div>
        )}
        <div className="grid grid-cols-3" style={{ gap: vars.space['6'] }}>
          {(expired ? [...vipProducts, ...vipProducts] : vipProducts).map((item, index) => (
            <div
              key={index}
              className="bg-card flex flex-col relative min-w-0"
              style={{
                padding: vars.space['6'],
                borderRadius: vars.radius['9'],
                gap: vars.space['4'],
              }}
            >
              <img src={item.image} alt="" className="w-full aspect-square object-contain" />
              {item.chilled && <ChilledTag />}
              <span className="type-standard-12 text-primary line-clamp-2" style={{ minHeight: vars.size['32'] }}>
                {item.title}
              </span>
              <span className="type-standard-11 text-brand">{item.tag}</span>
              <ProductPrice item={item} onAdd={onAdd} />
            </div>
          ))}
        </div>
      </div>
      <OptionalPressable
        className="flex items-center justify-center type-header-14"
        onPress={ctx.handler('viewAllVip')}
        style={{ ...goldButton, height: vars.size['36'] }}
      >
        查看全部绿卡价商品 <Icon name="Right 2" size={16} />
      </OptionalPressable>
    </section>
  )
}

function PickRail({ items, daily, onPick }: { items: PickItem[]; daily?: boolean; onPick?: ItemPress }) {
  const [rules, setRules] = useState(false)
  const columns = daily ? Math.ceil(items.length / 2) : items.length
  return (
    <>
      <div
        className="flex items-baseline"
        style={{ paddingInline: vars.space['6'], gap: vars.space['6'], color: vars.couponCard.memberAccent }}
      >
        <span className="type-header-14">{daily ? '每日领菜' : '新品尝鲜'}</span>
        <span className="type-standard-10">{daily ? '精选好物天天领～' : '以下新品仅尝鲜一次哦～'}</span>
      </div>
      <div className="grid" style={{ ...rail, gridTemplateColumns: `repeat(${columns}, 30%)` }}>
        {items.map((pick) => (
          <div
            key={pick.id}
            className="bg-card flex flex-col min-w-0"
            style={{
              borderRadius: vars.radius['9'],
              padding: vars.space['6'],
              gap: vars.space['3'],
            }}
          >
            <div
              className="relative flex flex-col items-center justify-center"
              style={{ height: `calc(${vars.size['72']} + ${vars.size['6']})` }}
            >
              <img src={pick.image} alt="" className="object-contain min-h-0 max-h-full" />
              {pick.soldOut && (
                <span
                  className="absolute type-standard-11 text-inverse"
                  style={{
                    background: vars.color.bg.mask,
                    borderRadius: vars.radius.full,
                    paddingInline: vars.space['16'],
                    paddingBlock: vars.space['4'],
                  }}
                >
                  领光了
                </span>
              )}
              {pick.id === 'card' && (
                <button
                  type="button"
                  className="flex items-center type-standard-10 text-tertiary"
                  aria-expanded={rules}
                  onClick={() => setRules(!rules)}
                >
                  了解规则
                  <Icon name="Right 2" size={12} />
                </button>
              )}
            </div>
            <span className="type-standard-12 text-primary line-clamp-2" style={{ minHeight: vars.size['32'] }}>
              {pick.title}
            </span>
            <span className="type-strike-10 text-tertiary"><span className="gc-yen">¥</span>{pick.originPrice}</span>
            <OptionalPressable
              className="type-header-12 text-center mt-auto flex items-center justify-center"
              style={{
                ...goldButton,
                height: vars.cartButton.sizeLarge,
                ...(pick.soldOut && { background: vars.color.text.disabled, color: vars.color.text.inverse }),
              }}
              onPress={!pick.soldOut && onPick ? () => onPick({ id: pick.id }) : undefined}
            >
              {pick.soldOut ? (
                '太火爆了'
              ) : pick.buttonText.startsWith('0') ? (
                <>
                  <span className="type-price-16">0</span>
                  {pick.buttonText.slice(1)}
                </>
              ) : (
                pick.buttonText
              )}
            </OptionalPressable>
          </div>
        ))}
      </div>
      {canUseDom && (
        <Sheet visible={rules} title="领取规则" onClose={() => setRules(false)}><p className="type-standard-14 text-secondary" style={{padding:"var(--space-12) 16px 32px"}}>限量供应，每天可领一款，购物满39元可享。</p></Sheet>
      )}
    </>
  )
}

function FreePicks({ data, ctx }: { data: Benefits; ctx: Context }) {
  const [rules, setRules] = useState(false)
  const member = data.membership === 'member'
  const onPick = member ? ctx.handler('freePickPress') : () => showToast('开通会员可领')
  return (
    <section
      data-benefit="free"
      className="bg-card flex flex-col"
      style={{ ...panel, paddingBottom: vars.space['10'], gap: vars.space['9'] }}
    >
      <Heading title="免费领菜 每天领1款" sub="天天0元享">
        {member ? (
          <button
            type="button"
            className="ml-auto flex items-center type-standard-11 text-tertiary"
            style={{ gap: vars.space['3'] }}
            aria-expanded={rules}
            onClick={() => setRules(!rules)}
          >
            规则
            <Icon name="Info circle" size={12} />
          </button>
        ) : (
          <Saving amount={148} />
        )}
      </Heading>
      {canUseDom && (
        <Sheet visible={rules} title="领取规则" onClose={() => setRules(false)}><p className="type-standard-14 text-secondary" style={{padding:"var(--space-12) 16px 32px"}}>每日领菜限领一款，新品每款限尝鲜一次。</p></Sheet>
      )}
      <div
        className="flex flex-col"
        style={{
          background: vars.couponCard.memberBg,
          padding: vars.space['6'],
          paddingTop: vars.space['10'],
          marginTop: vars.space['5'],
          gap: vars.space['9'],
          borderRadius: vars.radius.card,
        }}
      >
        <PickRail
          items={member ? data.freePicks : data.freePicks.map((p) => ({ ...p, soldOut: false }))}
          daily
          onPick={onPick}
        />
        {data.trials?.length ? (
          <PickRail
            items={member ? data.trials : data.trials.map((p) => ({ ...p, soldOut: false }))}
            onPick={() => showToast(member ? '领取成功' : '开通会员可领')}
          />
        ) : null}
      </div>
      <span
        className="flex items-center type-standard-11 text-tertiary"
        style={{ gap: vars.space['3'], paddingLeft: vars.space['3'] }}
      >
        <Icon name="Info circle" size={12} />
        限量供应，购物满39.00元可享
      </span>
    </section>
  )
}

const ticketEdge = {
  maskImage: ['left', 'right']
    .map(
      (side) => `radial-gradient(circle at ${side} 50%, transparent ${vars.size['4']}, currentColor ${vars.size['5']})`,
    )
    .join(', '),
  maskComposite: 'intersect',
} as const

function ExpansionLabel({ badge = false }: { badge?: boolean }) {
  return (
    <span
      className={
        badge
          ? 'absolute flex items-center type-header-10 text-inverse'
          : 'relative flex items-center type-header-11 text-inverse'
      }
      style={{
        top: badge ? `calc(-1 * ${vars.space['6']})` : undefined,
        left: badge ? vars.space['3'] : undefined,
        height: badge ? vars.size['16'] : `calc(${vars.size['20']} + ${vars.size['2']})`,
        background: badge ? vars.couponCard.ctaBg : vars.couponCard.expandBg,
        paddingLeft: badge ? vars.space['5'] : vars.space['10'],
        paddingRight: badge ? vars.space['8'] : vars.space['12'],
        borderRadius: badge ? `${vars.radius.full} ${vars.radius.full} ${vars.radius.full} 0` : vars.radius.full,
        boxShadow: badge
          ? undefined
          : `0 ${vars.space['3']} ${vars.size['4']} color-mix(in srgb, ${vars.color.price.default} 25%, transparent)`,
      }}
    >
      {badge ? '可膨胀' : '立即膨胀'}
      <img
        src={couponExpandArrow}
        alt=""
        className="absolute bottom-0 pointer-events-none"
        style={{ right: `calc(-1 * ${vars.space['4']})`, height: '90%', width: 'auto' }}
      />
    </span>
  )
}

function Coupons({ data, ctx }: { data: Benefits; ctx: Context }) {
  const [showAll, setShowAll] = useState(false)
  function onClaim() {
    showToast(data.membership === 'member' ? '领取成功' : '开通会员可领')
  }
  return (
    <section
      data-benefit="coupon"
      className="bg-card flex flex-col"
      style={{ ...panel, paddingBottom: vars.space['15'] }}
    >
      <Heading title="绿卡专享券" sub="每周可领7张，每周一零点更新">
        {data.membership !== 'member' && <Saving amount={152} />}
      </Heading>
      <div className="flex" style={{ ...rail, paddingTop: vars.space['6'] }}>
        {data.coupons.map((cp) => (
          <div
            key={cp.id}
            className="relative flex flex-col items-center"
            style={{
              flex: '0 0 23.25%',
              gap: vars.space['5'],
              color: vars.greenCardBenefits.couponInk,
              paddingBottom: vars.space['9'],
            }}
          >
            <span
              aria-hidden
              className="absolute inset-x-0 bottom-0"
              style={{
                top: vars.space['18'],
                borderRadius: vars.radius.card,
                background: vars.greenCardBenefits.voucher,
              }}
            />
            <div
              className="relative flex flex-col items-center"
              style={{
                width: `calc(100% - ${vars.space['6']})`,
                borderRadius: vars.radius.card,
                background: `linear-gradient(${vars.color.bg.card}, transparent), ${vars.couponCard.memberBg}`,
                boxShadow: `inset 0 0 0 ${vars.size['1']} ${vars.couponCard.memberBorder}, 0 ${vars.size['1']} ${vars.color.bg.card}`,
                borderBottomLeftRadius: '50% 15%',
                borderBottomRightRadius: '50% 15%',
                paddingTop: vars.space['9'],
                paddingBottom: vars.space['9'],
              }}
            >
              <span className="type-price-28">
                <span className="type-price-12"><span className="gc-yen">¥</span></span>
                {cp.amount}
              </span>
              <span className="type-standard-11 whitespace-nowrap">{cp.threshold}</span>
            </div>
            {cp.expandable && <ExpansionLabel badge />}
            <span className="relative type-standard-10 truncate max-w-full">{cp.scope}</span>
            <OptionalPressable
              className="relative type-header-11"
              onPress={cp.claimed ? undefined : onClaim}
              style={{
                background: `linear-gradient(90deg, transparent, ${vars.couponCard.memberBorder}), ${vars.couponCard.memberBg}`,
                borderRadius: vars.radius.full,
                paddingBlock: vars.space['4'],
                paddingInline: vars.space['10'],
              }}
            >
              {cp.claimed ? '已领取' : '立即领取'}
            </OptionalPressable>
          </div>
        ))}
      </div>
      <div
        className="relative flex flex-col"
        style={{
          background: `radial-gradient(ellipse at top left, ${vars.couponCard.memberDivider}, transparent 12%), ${vars.greenCardBenefits.boost}`,
          padding: vars.space['6'],
          paddingTop: vars.space['10'],
          gap: vars.space['9'],
          borderRadius: vars.radius.card,
        }}
      >
        <span
          aria-hidden
          className="absolute bottom-full"
          style={{
            left: vars.size['32'],
            width: vars.size['20'],
            height: vars.size['5'],
            background: vars.greenCardBenefits.boost,
            backgroundSize: `100% ${vars.size['72']}`,
            clipPath: 'polygon(0 100%, 20% 85%, 44% 6%, 50% 0, 56% 6%, 80% 85%, 100% 100%)',
          }}
        />
        <div className="flex items-center justify-between text-inverse">
          <strong
            className="type-header-14 flex items-center"
            style={{ gap: vars.space['3'], paddingLeft: vars.space['3'] }}
          >
            专享券超值膨胀
            <Icon name="Question circle" size={12} />
          </strong>
          <button
            type="button"
            className="type-standard-11 flex items-center"
            aria-expanded={showAll}
            onClick={() => setShowAll(!showAll)}
          >
            全部 {boostOffers.length} 张
            <Icon name="Right 2" size={12} />
          </button>
        </div>
        {canUseDom && <BoostSheet visible={showAll} close={()=>setShowAll(false)} member={data.membership==='member'} enroll={ctx.handler('enroll')}/>}
        <div className="flex" style={rail}>
          {boostOffers.map(({name,amount}, index) => (
            <OptionalPressable
              key={index}
              onPress={()=>setShowAll(true)}
              className="flex flex-col min-w-0"
              style={{
                ...ticketEdge,
                flex: '0 0 45.5%',
                borderRadius: vars.radius['9'],
                paddingBottom: vars.space['8'],
                background: `linear-gradient(125deg, ${vars.color.bg.card} 25%, transparent), ${vars.couponCard.regularBg}`,
              }}
            >
              <span
                className="type-standard-11 self-start truncate max-w-full"
                style={{
                  background: vars.couponCard.memberBg,
                  color: vars.couponCard.memberAccent,
                  paddingInline: vars.space['5'],
                  paddingTop: vars.space['3'],
                  borderTopLeftRadius: vars.radius['9'],
                  borderBottomRightRadius: vars.radius['9'],
                }}
              >
                {name}
              </span>
              <div className="flex items-end w-full" style={{ paddingInline: vars.space['6'] }}>
                <img
                  src={data.artwork?.goods}
                  alt=""
                  className="bg-card object-contain"
                  style={{ width: '37%', borderRadius: vars.radius['6'] }}
                />
                <div className="flex flex-col items-center flex-1 text-price">
                  <span className="type-price-28" style={{ lineHeight: vars.size['24'] }}>
                    <span className="type-price-14"><span className="gc-yen">¥</span></span>
                    {amount.split('.')[0]}
                    {amount.includes('.') && <span className="type-price-16">.{amount.split('.')[1]}</span>}
                  </span>
                  <span className="type-standard-11" style={{ marginBottom: vars.space['3'] }}>
                    满55元可用
                  </span>
                  <ExpansionLabel />
                </div>
              </div>
            </OptionalPressable>
          ))}
        </div>
      </div>
      <span className="type-standard-14 text-tertiary" style={{ marginTop: vars.space['6'] }}>
        专享福利券，不定期发放
      </span>
      <div className="flex" style={rail}>
        {['休闲百货券', '全场通用券', '休闲百货券'].map((label, index) => (
          <div
            key={index}
            className="flex flex-col"
            style={{ flex: '0 0 44%', gap: vars.space['6'], color: vars.greenCardBenefits.couponInk }}
          >
            <OptionalPressable
              className="flex items-center"
              style={{
                ...ticketEdge,
                background: vars.greenCardBenefits.voucher,
                borderRadius: vars.radius['9'],
                padding: vars.space['6'],
                paddingBlock: vars.space['9'],
              }}
              onPress={onClaim}
            >
              <div className="flex flex-col type-standard-10" style={{ gap: vars.space['4'] }}>
                {label}
                <img
                  src={index === 1 ? data.artwork?.packet : data.artwork?.goods}
                  alt=""
                  style={{ width: `calc(${vars.size['44']} + ${vars.size['10']})`, borderRadius: vars.radius['6'] }}
                />
              </div>
              <div className="flex flex-col flex-1 items-center" style={{ gap: vars.space['3'] }}>
                <span className="type-price-24">
                  <span className="type-price-12"><span className="gc-yen">¥</span></span>8.1
                </span>
                <span className="type-standard-10">满55元可用</span>
                <span
                  className="type-header-11"
                  style={{ ...goldButton, display:'inline-flex',alignItems:'center',justifyContent:'center',height:vars.size['20'],minWidth:64,paddingInline:vars.space['10'],lineHeight:1,background:'linear-gradient(105deg,#ffebba,#f2ce7b)' }}
                >
                  立即领取
                </span>
              </div>
            </OptionalPressable>
            <span className="type-standard-10">{index === 0 ? '今日可领' : '10.16–10.31期间每周可领一张'}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

const categories = [
  { name: '定制乐趣', count: 37, title: '叮咚卡便携餐具套装' },
  { name: '生活服务', count: 3, title: '生活服务会员权益' },
  { name: '出行特权', count: 3, title: '出行会员权益' },
  { name: '摄影娱乐', count: 3, title: '摄影娱乐会员权益' },
]

function Lifestyle({ data, ctx }: { data: Benefits; ctx: Context }) {
  const [category, setCategory] = useState(categories[0])
  const [expanded, setExpanded] = useState(false)
  // 已领取按「分类 + 卡片序号」记：切走再切回来仍是「已领取」（原型不落库，刷新页面会重置）
  const [claimed, setClaimed] = useState<ReadonlySet<string>>(() => new Set())
  const twoRows = !expanded && category.count > 3
  const isMember = data.membership === 'member'
  const claim = isMember ? ctx.handler('lifeClaim') : ctx.handler('enroll')
  const claimCard = (key: string) => {
    if (claimed.has(key)) return
    setClaimed((previous) => new Set(previous).add(key))
    claim?.()
  }
  return (
    <section data-benefit="life" className="flex flex-col bg-card" style={{ ...panel, paddingTop: vars.space['18'] }}>
      <Heading title="生活特权" sub="甄选优质品牌，更多省钱权益">
        <button
          type="button"
          className="ml-auto shrink-0 flex items-center type-standard-12 text-brand"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? '收起' : '更多权益'}
          <Icon name="Right 2" size={12} />
        </button>
      </Heading>
      <div className="flex" style={rail}>
        {categories.map((item) => (
          <button
            key={item.name}
            type="button"
            aria-pressed={category === item}
            className="shrink-0 type-standard-14"
            onClick={() => setCategory(item)}
            style={{
              background: category === item ? vars.gradient.memberGreen : undefined,
              borderRadius: vars.radius.full,
              paddingInline: vars.space['8'],
              minHeight: vars.size['24'],
              color: category === item ? vars.color.text.inverse : vars.color.text.primary,
            }}
          >
            {item.name}{' '}
            <span className="type-standard-10" style={{ opacity: vars.opacity.mask }}>
              ({item.count}件)
            </span>
          </button>
        ))}
      </div>
      <div
        key={category.name}
        className={expanded ? 'grid grid-cols-3' : 'grid grid-flow-col'}
        style={{ ...rail, gridAutoColumns: '27.5%', gridTemplateRows: twoRows ? 'auto auto' : undefined }}
      >
        {Array.from({ length: category.count }, (_, index) => {
          const key = `${category.name}-${index}`
          const done = isMember && claimed.has(key)
          return (
          <div key={index} className="flex flex-col" style={{ gap: vars.space['6'], paddingBottom: vars.space['6'] }}>
            <div
              style={{
                background: vars.greenCardBenefits.placeholder,
                height: vars.size['72'],
                borderRadius: vars.radius['9'],
              }}
            />
            <span className="type-standard-12 text-primary" style={{ paddingInline: vars.space['6'] }}>
              {category.title}
            </span>
            <OptionalPressable
              className="type-header-11 text-center"
              aria-disabled={done || undefined}
              onPress={done ? undefined : () => claimCard(key)}
              style={{
                ...goldButton,
                paddingBlock: vars.space['6'],
                marginInline: vars.space['6'],
                ...(done ? claimedButton : null),
              }}
            >
              {done ? '已领取' : '立即领取'}
            </OptionalPressable>
          </div>
          )
        })}
      </div>
    </section>
  )
}

export function MemberOffers({ data, ctx }: { data: Benefits; ctx: Context }) {
  return (
    <>
      <OptionalPressable onPress={ctx.handler('trialPress')} className="block">
        <img
          src={data.artwork?.tasting}
          alt="叮咚邀您免费尝，每周五上新品，点击报名"
          className="block mx-auto"
          style={{ width: '95%' }}
        />
        <span aria-hidden className="flex justify-center" style={{ gap: vars.space['6'], marginTop: vars.space['5'] }}>
          {[false, true, false].map((active, index) => (
            <span
              key={index}
              style={{
                width: vars.size['4'],
                height: vars.size['4'],
                borderRadius: vars.radius.full,
                background: active ? vars.color.member.default : vars.color.border.divider,
              }}
            />
          ))}
        </span>
      </OptionalPressable>
      {data.freePicks.length > 0 && <FreePicks data={data} ctx={ctx} />}
      {data.coupons.length > 0 && <Coupons data={data} ctx={ctx} />}
      <Lifestyle data={data} ctx={ctx} />
    </>
  )
}

export function Privilege({ item, onPress }: { item: Benefits['privileges'][number]; onPress?: ItemPress }) {
  const service = item.id === 'vip-service'
  const delivery = item.id === 'free-delivery'
  const count = delivery && item.headline.match(/^(.*?)(\d+次)(.*)$/)
  return (
    <section
      data-benefit={item.id === 'member-day' ? 'day' : item.id}
      className="bg-card flex flex-col"
      style={{ ...panel, gap: vars.space['15'] }}
    >
      <Heading title={item.sectionTitle} sub={item.sectionSub} />
      <OptionalPressable
        className="flex items-stretch overflow-hidden text-left text-inverse"
        onPress={onPress && (() => onPress({ id: item.id }))}
        style={{
          background: vars.greenCardBenefits.privilege,
          borderRadius: vars.radius.card,
          minHeight: `calc(${vars.size['72']} + ${vars.size['18']})`,
        }}
      >
        <div
          className="flex-1 flex flex-col justify-center"
          style={{ paddingLeft: vars.space['18'], paddingBlock: vars.space['6'] }}
        >
          <span className="type-standard-14">
            {count ? (
              <>
                {count[1]}
                <strong className="type-price-16" style={{ color: vars.profileHeader.statusColor }}>
                  {count[2]}
                </strong>
                {count[3]}
              </>
            ) : service ? (
              '您当前享受'
            ) : (
              item.headline
            )}
          </span>
          {service && <span className="type-standard-14">专属星级客服接待</span>}
          <span
            className={delivery ? 'type-standard-11' : 'type-standard-14'}
            style={delivery ? { color: vars.profileHeader.statusColor, marginTop: vars.space['6'] } : undefined}
          >
            {item.desc}
          </span>
          {!delivery && (
            <span
              className="type-standard-10 flex"
              style={{
                color: vars.profileHeader.statusColor,
                marginTop: vars.space['6'],
                gap: vars.space['12'],
              }}
            >
              {service
                ? ['专属热线', '专属在线客服'].map((label) => (
                    <span key={label} className="flex items-center underline">
                      {label}
                      <Icon name="Right 2" size={12} />
                    </span>
                  ))
                : '具体权益以活动当日为准'}
            </span>
          )}
        </div>
        <div className="relative" style={{ width: '37%' }}>
          <img
            src={item.art}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
            style={{ maskImage: 'linear-gradient(to right, transparent, currentColor 24%)' }}
          />
        </div>
      </OptionalPressable>
    </section>
  )
}

export function StudyTrips({ cover }: { cover: string }) {
  const titles = [
    '活动名称最多展示二十个字活动名称最多展示二十个字活动名称最多',
    '活动名称最多展示二十个字两行样式',
    '活动名称一行样式',
  ]
  return (
    <section
      className="flex flex-col"
      style={{
        ...panel,
        gap: vars.space['6'],
        paddingTop: vars.space['18'],
        background: `linear-gradient(${vars.color.bg.card}, transparent 22%)`,
      }}
    >
      <div style={{ marginBottom: vars.space['12'] }}>
        <Heading title="游学叮咚" sub="不定时线下亲子活动" />
      </div>
      {titles.map((title, index) => (
        <div
          key={title}
          className="bg-card flex"
          style={{ padding: vars.space['6'], borderRadius: vars.radius.card, gap: vars.space['9'] }}
        >
          <img
            src={cover}
            alt="一个订单的奇妙之旅"
            className="aspect-square object-cover"
            style={{ width: '32.5%', alignSelf: 'flex-start', borderRadius: vars.radius['9'] }}
          />
          <div className="flex flex-col flex-1 min-w-0" style={{ gap: vars.space['6'], paddingBlock: vars.space['6'] }}>
            <div className="type-standard-14 text-primary line-clamp-2">{title}</div>
            {index === 2 ? (
              <span className="type-standard-11 text-member">兜底样式｜上海市崇明区｜共3天</span>
            ) : (
              <div className="flex flex-wrap" style={{ gap: vars.space['3'] }}>
                {(index === 0
                  ? ['推荐理由一', '推荐理由二', '推荐理由三']
                  : ['适合年龄 7~14岁', '上海市崇明区', '共3天']
                ).map((tag, i) => (
                  <span
                    key={tag}
                    className="type-standard-11"
                    style={{
                      color: i === 0 ? vars.color.text.inverse : vars.color.member.default,
                      background: i === 0 ? vars.color.member.default : vars.color.member.subtle,
                      paddingInline: vars.space['3'],
                      paddingBlock: vars.space['1'],
                      borderRadius: vars.radius['3'],
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            <div className="flex justify-between items-baseline mt-auto">
              <span className="type-standard-10 text-tertiary">最早可约26年12月30日</span>
              <span className="type-price-16 text-primary">
                <span className="gc-yen">¥</span>3000.9<span style={{marginLeft:vars.space['2']}} className="type-standard-10 text-tertiary">起</span>
              </span>
            </div>
          </div>
        </div>
      ))}
      <span className="type-standard-11 text-tertiary">具体权益以当期活动介绍为准</span>
    </section>
  )
}

function Saving({ amount }: { amount: number }) {
  return (
    <span
      className="ml-auto shrink-0 flex flex-col items-center"
      style={{
        background: vars.gradient.memberGreenDeep,
        color: vars.profileHeader.statusColor,
        width: `calc(${vars.size['44']} + ${vars.size['16']})`,
        height: vars.size['36'],
        borderRadius: vars.radius.card,
        borderBottomRightRadius: vars.radius['3'],
        marginBlock: `calc(-1 * ${vars.space['9']})`,
        alignSelf: 'center',
        justifyContent: 'center',
      }}
    >
      <span className="type-price-16"><span className="gc-yen">¥</span>{amount}</span>
      <span className="type-standard-9">平均可省</span>
    </span>
  )
}

export function Overview({ data }: { data: Benefits }) {
  const names = [
    '天天返现',
    '免费领菜',
    '绿卡专享券',
    '免配送费',
    '生活特权',
    '专属客服',
    '游学叮咚',
    '绿卡会员日',
    '绿卡专享价',
  ]
  const subs = [
    '买越多返越多',
    <>平均可省 <span className="gc-yen">¥</span>138</>,
    <>平均可省 <span className="gc-yen">¥</span>152</>,
    <>平均可省 <span className="gc-yen">¥</span>86</>,
    '甄选优质品牌',
    '极速专线',
    '线下亲子活动',
    '低价爆品',
    '会员甄选',
  ]
  return (
    <section
      className="bg-card relative flex flex-col"
      style={{
        ...panel,
        padding: vars.space['12'],
        gap: vars.space['6'],
        marginTop: `calc(-1 * ${vars.space['16']})`,
        color: vars.profileHeader.actionColor,
      }}
    >
      <h2 className="text-center type-header-14">
        会员专享 <strong className="type-price-20 text-member">9</strong> 大权益
      </h2>
      <div className="grid grid-cols-2" style={{ gap: vars.space['6'] }}>
        {names.slice(0, 3).map((name, i) => (
          <div
            key={name}
            className={i === 0 ? 'relative flex items-center col-span-2' : 'relative flex items-center'}
            style={{
              background: vars.greenCardBenefits.voucher,
              borderRadius: vars.radius['9'],
              padding: vars.space['6'],
              gap: vars.space['6'],
            }}
          >
            <div className="flex-1 flex flex-col" style={{ paddingLeft: vars.space['3'], gap: vars.space['5'] }}>
              <span className="absolute top-0 left-0 type-header-10" style={corner}>
                权益{i + 1}
              </span>
              <strong className="type-header-14">{name}</strong>
              <span className="type-standard-11" style={{ color: vars.couponCard.memberAccent }}>
                {subs[i]}
              </span>
            </div>
            {i === 2 ? (
              <div className="bg-card flex flex-col items-center justify-center" style={tile}>
                <strong className="type-price-20">
                  <span className="gc-yen">¥</span>188<span className="type-standard-11">/月</span>
                </strong>
                <span className="type-standard-10" style={{ marginTop: vars.space['12'] }}>
                  每周可领
                </span>
              </div>
            ) : (
              (i === 0
                ? [data.vipProducts[0], data.vipProducts[2], data.vipProducts[1]]
                : data.vipProducts.slice(0, 1)
              ).map(
                (item, j) =>
                  item && (
                    <div key={item.id} className="bg-card flex flex-col items-center relative justify-end" style={tile}>
                      <img
                        src={item.image}
                        alt=""
                        className="w-full object-contain min-h-0"
                        style={{ opacity: item === data.vipProducts.at(1) ? vars.opacity.mask : undefined }}
                      />
                      {j === 2 && (
                        <span
                          className="absolute type-standard-10 text-inverse"
                          style={{
                            top: '34%',
                            background: vars.color.bg.mask,
                            paddingInline: vars.space['9'],
                            borderRadius: vars.radius.full,
                          }}
                        >
                          补货中
                        </span>
                      )}
                      <span className="type-header-11 text-member">
                        {i === 1 ? (
                          <>
                            <span className="gc-yen">¥</span>0 <s className="text-tertiary type-standard-10"><span className="gc-yen">¥</span>50.9</s>
                          </>
                        ) : (
                          ['返10元', '返9.9元', '返6.66元'][j]
                        )}
                      </span>
                    </div>
                  ),
              )
            )}
          </div>
        ))}
      </div>
      <div className="flex" style={{ ...rail, marginRight: `calc(-1 * ${vars.space['12']})` }}>
        {names.slice(3).map((name, i) => (
          <div
            key={name}
            className="relative flex flex-col justify-end"
            style={{
              flex: '0 0 27%',
              height: vars.size['72'],
              padding: vars.space['9'],
              gap: vars.space['4'],
              background: vars.greenCardBenefits.voucher,
              borderRadius: vars.radius['9'],
            }}
          >
            <span className="absolute top-0 left-0 type-header-10" style={corner}>
              权益{i + 4}
            </span>
            <span className="type-header-14">{name}</span>
            <span className="type-standard-11" style={{ color: vars.couponCard.memberAccent }}>
              {subs[i + 3]}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
const corner = { background: vars.profileHeader.statusColor, padding: vars.space['3'], borderRadius: vars.radius['6'] }
const tile = {
  width: vars.size['72'],
  height: `calc(${vars.size['72']} + ${vars.size['15']})`,
  padding: vars.space['3'],
  borderRadius: vars.radius['6'],
}

export function DaySale({ data, ctx }: { data: Benefits; ctx: Context }) {
  const picks = [
    ...data.vipProducts,
    ...['oil', 'berry', 'cod'].map((id) => [...data.freePicks, ...(data.trials ?? [])].find((p) => p.id === id)),
  ].filter((p): p is Product | PickItem => !!p)
  const add = ctx.handler('productAdd')
  return (
    <section data-benefit="day" className="flex flex-col bg-card" style={{ ...panel, gap: vars.space['18'] }}>
      <Heading title="绿卡会员日" sub="每周二、周五提供更多低价爆品">
        <Saving amount={138} />
      </Heading>
      <div className="gc-day">
        <div className="gc-clock type-standard-11">
          <span className="gc-calendar" role="img" aria-label="周二" />
          距结束 <b>23</b>:<b>59</b>:<b>59</b>
          <span className="gc-crowd" aria-hidden />
          <span style={{ color: '#ba2929' }}>36.6万+人正在围观</span>
        </div>
        <div className="grid" style={{ ...rail, gridTemplateColumns: 'repeat(4,31%)' }}>
          {[...picks.slice(0, 3), picks[0], ...picks.slice(3), picks[1]].map(
            (p, i) =>
              p && (
                <div
                  key={i}
                  className="relative flex flex-col bg-card"
                  style={{ padding: vars.space['6'], gap: vars.space['4'], borderRadius: vars.radius['9'] }}
                >
                  <img src={p.image} alt="" className="w-full aspect-square object-contain" />
                  {(i === 4 || i === 6) && <ChilledTag />}
                  {i === 2 && <span className="gc-clean" role="img" aria-label="清洁标签" />}
                  {i === 6 && (
                    <span
                      className="absolute type-standard-9 text-inverse"
                      style={{
                        left: vars.space['6'],
                        top: 'auto', transform:'translateY(-100%)', marginTop:'calc(100% - var(--space-6))',height:vars.size['15'],display:'inline-flex',alignItems:'center',gap:vars.space['2'],
                        background: vars.gradient.memberGreen,
                        borderRadius: vars.radius['4'],
                        paddingInline: vars.space['4'],
                      }}
                    >
                      <svg width="9" height="12" viewBox="0 0 10 14" aria-hidden="true"><path fill="#ffdd94" d="m1 0 3 2 2-2 3 1-1 3H2zM5 4c6 0 6 6 0 10C-1 10-1 4 5 4Z"/></svg>绿卡专享
                    </span>
                  )}
                  <span className="type-standard-12 line-clamp-2" style={{ minHeight: vars.size['32'] }}>
                    {(i === 2 || i === 4) && (
                      <span
                        className="type-standard-10 text-inverse"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          height: vars.size['14'],
                          paddingInline: vars.space['3'],
                          background: vars.color.status.error,
                          borderRadius: vars.radius['3'],
                        }}
                      >
                        新品
                      </span>
                    )}{' '}
                    {i === 4 ? '润年冷榨有机山茶油 2L/瓶' : i === 5 ? '进口蓝莓 约500g' : p.title}
                  </span>
                  <span className="type-standard-10 text-price" style={{ height: vars.size['16'] }}>
                    {[0, 1, 4].includes(i) ? (
                      <>
                        <span className="gc-chip">
                          <b>折</b>5折
                        </span>{' '}
                        <span className="gc-chip">2件28元</span>
                      </>
                    ) : (
                      <span className="gc-chip gc-threshold">
                        <b>
                          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffdf91" d="M1 7l6 2 5-6 5 6 6-2-2 13H3z"/><path fill="var(--color-member-default)" d="M7 11h3l2 4 4-5h3l-7 9h-2z"/></svg>
                        </b>
                        满99减40
                      </span>
                    )}
                  </span>
                  <div className="flex items-center justify-between mt-auto">
                    <Price
                      size="compact"
                      tone={i < 2 ? 'default' : 'member'}
                      value={i < 2 ? '38.76' : '36.76'}
                      layout="stacked"
                      regularPrice={i < 2 || i === 4 ? undefined : '38.76'}
                      memberPrice={i === 1 ? '36.76' : undefined}
                      originalPrice={i === 4 ? '40.76' : undefined}
                      unit="/份"
                    />
                    <CartButton
                      size="large"
                      badge={{ count: i === 6 ? 100 : 1 }}
                      onPress={add && (() => add({ id: p.id }))}
                    />
                  </div>
                </div>
              ),
          )}
        </div>
      </div>
    </section>
  )
}

export function CompareBenefit({ item, onPress }: { item: Benefits['privileges'][number]; onPress?: () => void }) {
  const delivery = item.id === 'free-delivery'
  return (
    <section data-benefit={item.id} className="flex flex-col bg-card" style={{ ...panel, gap: vars.space['15'] }}>
      <Heading title={item.sectionTitle} sub={item.sectionSub}>
        {delivery && <Saving amount={152} />}
      </Heading>
      <OptionalPressable
        onPress={onPress}
        className="relative overflow-hidden flex items-center justify-between type-standard-14 text-left"
        style={{
          background: vars.greenCardBenefits.privilege,
          height: `calc(${vars.size['72']} + ${vars.size['18']})`,
          borderRadius: vars.radius.card,
        }}
      >
        <img
          className="absolute h-full object-cover"
          src={item.art}
          alt=""
          style={{ left: '36%', width: '37%', maskImage: 'linear-gradient(to right,transparent,currentColor 25%)' }}
        />
        <span className="relative text-inverse" style={{ paddingLeft: vars.space['18'] }}>
          开通绿卡会员享受
          <br />
          {delivery ? (
            <>
              免配送费 <strong style={{ color: vars.profileHeader.statusColor }}>6次/月</strong>
            </>
          ) : (
            <>
              专属星级客服接待
              <br />
              预计24小时内处理完结
            </>
          )}
          <br />
          <span className="type-standard-10" style={{ color: vars.profileHeader.statusColor }}>
            {delivery ? '下单自动抵扣，无需领取' : '专属在线客服 ›　专属热线 ›'}
          </span>
        </span>
        <span
          className="relative h-full flex items-center justify-end text-right"
          style={{
            width: '46%',
            paddingRight: vars.space['12'],
            background: vars.greenCardBenefits.placeholder,
            clipPath: 'polygon(36% 0,100% 0,100% 100%,0 100%)',
          }}
        >
          {delivery ? (
            <>
              您当前仅可体验
              <br />
              免配送费 1次
            </>
          ) : (
            <>
              您当前不享受
              <br />
              专属客服服务
            </>
          )}
        </span>
      </OptionalPressable>
    </section>
  )
}
