import {GiftArtwork} from './GiftArtwork.js'
import backgroundOverlay from '../cart-product-card/assets/benefit-3.png'
import {vars} from '@ddmc-ds/tokens'
import {Icon,OptionalPressable,Tag} from '@ddmc-ds/ui'
import {componentMarkers} from '@ddmc-ds/ui/contracts'
import {cartBenefitCardMeta} from './cart-benefit-card.meta.js'
import member from './assets/member.svg'
import watermark from './assets/vip-watermark.svg'
import newcomerBackground from './assets/newcomer-background.png'
export interface CartBenefitCardProps {
 benefitKind?:'coupons'|'vegetables'|'renewal-gift'|'expired-gift'|'welcome-gift'|'savings'
 membership?:'member'|'guest'
 images?:string[]
 variant?: 'guest'|'member'|'newcomer'
 savings?: string
 coupons?: string[]
 actionLabel?: string
 benefitText?: string
 onPress?:()=>void
 onClose?:()=>void
}
/** 权益金额和资格由调用方提供；展示组件不推算权益是否可用。 */
export function CartBenefitCard({variant='guest',benefitKind,membership='guest',images=[],savings,coupons=[],actionLabel,benefitText,onPress,onClose}:CartBenefitCardProps){
 const kind=benefitKind??(variant==='member'?'coupons':'savings')
 const isMember=membership==='member'||variant==='member'
 const gift=['renewal-gift','expired-gift','welcome-gift'].includes(kind)
 const headline=benefitText??(kind==='vegetables'?(isMember?'今日免费菜待领取':'0元好菜天天任选'):kind==='coupons'?(isMember?'':'可领7张专享券'):kind==='welcome-gift'?'开卡最高送价值':gift?'续费最高送价值':'开通绿卡会员，本单预计多省')
 const action=actionLabel??(kind==='coupons'?(isMember?'7张可领':'去领取'):kind==='vegetables'?'去领取':gift?'':'去看看')
 return <div {...componentMarkers(cartBenefitCardMeta)} className="relative flex items-center rounded-card overflow-hidden" style={{height:`calc(${vars.size['24']} + ${vars.space['9']})`,padding:vars.space['9'],gap:vars.space['6'],backgroundImage:variant==='newcomer'?vars.cartBenefitCard.newcomerGradient:gift||kind==='savings'?vars.cartBenefitCard.benefitGradient:vars.cartBenefitCard.benefitLightGradient}}>
  {variant!=='newcomer'&&<img src={backgroundOverlay} alt="" className="absolute inset-0 w-full h-full object-cover pointer-events-none"/>}
  {variant!=='newcomer'&&<img src={watermark} alt="" className="absolute top-0 pointer-events-none" style={{right:vars.space['32']}}/>}
  {variant==='guest'&&!isMember&&kind!=='coupons'&&<OptionalPressable onPress={onClose} aria-label="关闭开卡提示" className="relative shrink-0 bg-transparent p-0 text-secondary text-left"><Icon name="Close" size={12}/></OptionalPressable>}
  {variant!=='newcomer'&&<img src={member} alt="绿卡" className="relative shrink-0" style={{width:vars.size['20']}}/>}
  <div className="relative flex min-w-0 flex-1 items-center overflow-hidden whitespace-nowrap" style={{gap:vars.space['3']}}>
   {variant==='newcomer'?<><span className="relative rounded-3 overflow-hidden px-3 type-header-10 text-inverse"><img src={newcomerBackground} alt="" className="absolute inset-0 w-full h-full object-cover"/><span className="relative">新人专享</span></span><span className="type-standard-12 text-primary">{benefitText??'首单免基础配送费'}</span></>:<>
   {headline&&<span className="type-standard-12 text-primary shrink-0">{headline}{(gift||kind==='savings')&&savings&&<><span className="type-price-14 text-price">{savings}</span>{kind==='savings'?'元':kind==='renewal-gift'?'元1件好礼':'元2件好礼'}</>}</span>}
   {kind==='coupons'&&(coupons.length?coupons:['最高至8元','满55减4','满79减5','满89减6']).map((coupon,index)=><Tag key={index} size="18" tone={{bg:'promo-bar.gold-chip-bg',text:'cart-gift-card.tag-text',border:'product-card.green-cashback-border'}}>{coupon}</Tag>)}
   {gift&&<GiftArtwork kind={kind} amount={savings}/>}
   {images.map((src,i)=><img key={i} src={src} alt="权益商品" className="shrink-0 rounded-9 object-contain" style={{width:vars.size['24'],height:vars.size['24']}}/>)}
   </>}
  </div>
  {variant!=='newcomer'&&<OptionalPressable onPress={onPress} aria-label={action||'查看开卡礼'} className="relative flex shrink-0 items-center bg-transparent p-0 type-standard-12 text-left" style={{gap:vars.space['3'],color:vars.cartBenefitCard.benefitAction}}>{action}<Icon name="Right 2" size={12}/></OptionalPressable>}
 </div>
}
