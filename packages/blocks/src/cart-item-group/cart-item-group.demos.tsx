import cold from '../../../biz/src/cart-recommendations/assets/ice.svg'
import sourceGift from '../../../biz/src/cart-gift-card/assets/activity-product.png'
import couponGift from '../../../biz/src/cart-gift-card/assets/coupon-product.png'
import blindBox from '../../../biz/src/cart-gift-card/assets/blind-box.png'
import soldOut from '../../../biz/src/cart-gift-card/assets/sold-out-product.webp'
import {vars} from '@ddmc-ds/tokens'
import sodaImage from '../../../../content/assets/cart/product-yuanqi.png'
import giftImage from '../../../biz/src/cart-gift-card/assets/legacy-hammer.jpg'
import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { cartItemGroupBlock } from './index.js'

function ActivityExample({name}:{name:string}){
 const variant=cartItemGroupBlock.variants!.find(v=>v.name===name)!
 const props=cartItemGroupBlock.props.parse(variant.props)
 return cartItemGroupBlock.render({...props,items:props.items.map(item=>({...item,image:sodaImage})),gifts:props.gifts?.map(gift=>({...gift,image:giftImage,imageFit:'cover'}))},{id:name,emit:()=>{},handler:()=>undefined})
}
function SourceFloor({name}:{name:string}){
 const v=cartItemGroupBlock.variants!.find(v=>v.name===name)!
 const props=cartItemGroupBlock.props.parse(v.props)
 const imageOf=(kind?:string)=>kind==='blind-box'?blindBox:kind==='coupon'?couponGift:kind==='free-vegetable'?sodaImage:sourceGift
 const giftOf=(gift:NonNullable<typeof props.gifts>[number])=>({...gift,image:gift.title.includes('小锤')?giftImage:imageOf(gift.kind),imageFit:gift.title.includes('小锤')?'cover' as const:gift.imageFit,imageBadge:gift.imageBadge?cold:undefined,imageBadgeLabel:undefined,soldOutSummary:gift.soldOutSummary?{...gift.soldOutSummary,images:[soldOut,soldOut]}:undefined})
 return <div style={{width:vars.layout.screen.width}}>{cartItemGroupBlock.render({...props,gifts:props.gifts?.map(giftOf),items:props.items.map(item=>({...item,image:sodaImage,rowGift:item.rowGift?{...item.rowGift,image:item.rowGift.title.includes('小锤')?giftImage:sourceGift,imageFit:item.rowGift.title.includes('小锤')?'cover' as const:item.rowGift.imageFit,imageBadge:cold,imageBadgeLabel:undefined}:undefined}))},{id:name,emit:()=>{},handler:()=>undefined})}</div>
}
export const demos: Demo[] = [
  {
    name: 'default',
    label: '常规在售列表',
    render: () => {
      const ctx = demoBlockContext('cart-item-group-demo-default')
      return cartItemGroupBlock.render(
        cartItemGroupBlock.props.parse({
          title: '自营生鲜',
          items: [
            {
              id: 'c1',
              title: '崇明生态草莓 500g 精装盒',
              spec: '500g/盒',
              image: placeholderImage('生态草莓', 300, 300),
              price: '29.90',
              originPrice: '38.00',
              quantity: 2,
              checked: true,
              benefitTag: '直降¥8.1',
            },
            {
              id: 'c2',
              title: '日日鲜冷藏鲜牛奶 950ml',
              spec: '950ml/瓶',
              image: placeholderImage('鲜牛奶', 300, 300),
              price: '12.80',
              quantity: 1,
              checked: true,
            },
          ],
        }),
        ctx,
      )
    },
  },
  {
    name: 'with-expired',
    label: '包含失效商品',
    render: () => {
      const ctx = demoBlockContext('cart-item-group-demo-expired')
      return cartItemGroupBlock.render(
        cartItemGroupBlock.props.parse({
          title: '自营生鲜',
          items: [
            {
              id: 'c1',
              title: '崇明生态草莓 500g 精装盒',
              spec: '500g/盒',
              image: placeholderImage('生态草莓', 300, 300),
              price: '29.90',
              quantity: 1,
              checked: false,
            },
          ],
          expiredItems: [
            {
              id: 'e1',
              title: '鲜活小龙虾 1kg 尝鲜装',
              image: placeholderImage('小龙虾', 300, 300),
              price: '49.90',
              reason: '已售罄',
            },
          ],
        }),
        ctx,
      )
    },
  },
  {name:'reduction-unqualified',label:'满减·未达门槛',render:()=> <ActivityExample name="reduction-unqualified"/>},
  {name:'reduction-qualified',label:'满减·每满达标',render:()=> <ActivityExample name="reduction-qualified"/>},
  {name:'discount-unqualified',label:'满折·未达门槛',render:()=> <ActivityExample name="discount-unqualified"/>},
  {name:'discount-qualified',label:'满折·已享折扣',render:()=> <ActivityExample name="discount-qualified"/>},
  {name:'coupon-unqualified',label:'返券·未达门槛',render:()=> <ActivityExample name="coupon-unqualified"/>},
  {name:'coupon-qualified',label:'返券·已获优惠券',render:()=> <ActivityExample name="coupon-qualified"/>},
  {name:'gift-unqualified',label:'满赠·未达门槛',render:()=> <ActivityExample name="gift-unqualified"/>},
  {name:'gift-qualified',label:'满赠·达标',render:()=> <ActivityExample name="gift-qualified"/>},
  {name:'gift-multiple',label:'满赠·多件赠品',render:()=> <ActivityExample name="gift-multiple"/>},
  {name:'gift-sold-out',label:'满赠·已赠完',render:()=> <ActivityExample name="gift-sold-out"/>},
  {name:'fixed-bundle-unqualified',label:'M元N件·未达门槛',render:()=> <ActivityExample name="fixed-bundle-unqualified"/>},
  {name:'fixed-bundle-qualified',label:'M元N件·下一轮优惠',render:()=> <ActivityExample name="fixed-bundle-qualified"/>},
  {name:'mix-match-unqualified',label:'组合随心配·类别不足',render:()=> <ActivityExample name="mix-match-unqualified"/>},
  {name:'mix-match-qualified',label:'组合随心配·已优惠',render:()=> <ActivityExample name="mix-match-qualified"/>},
  {name:'nth-item-unqualified',label:'多买优惠·未达门槛',render:()=> <ActivityExample name="nth-item-unqualified"/>},{name:"figma-header-1998",label:"全场换购·未达门槛",render:()=> <SourceFloor name="figma-header-1998"/>},{name:"figma-header-92392",label:"全场换购·已达门槛",render:()=> <SourceFloor name="figma-header-92392"/>},{name:"figma-header-139250",label:"全场满赠·未达门槛",render:()=> <SourceFloor name="figma-header-139250"/>},{name:"figma-header-139256",label:"全场满赠·已达门槛",render:()=> <SourceFloor name="figma-header-139256"/>},{name:"figma-header-139294",label:"全场返券·未达门槛",render:()=> <SourceFloor name="figma-header-139294"/>},{name:"figma-header-139300",label:"全场返券·已达门槛",render:()=> <SourceFloor name="figma-header-139300"/>},{name:"figma-header-34618",label:"赠品券·未达门槛",render:()=> <SourceFloor name="figma-header-34618"/>},{name:"figma-header-34624",label:"赠品券·已达门槛",render:()=> <SourceFloor name="figma-header-34624"/>},{name:"figma-header-38929",label:"绿卡领菜·未达门槛",render:()=> <SourceFloor name="figma-header-38929"/>},{name:"figma-header-38935",label:"绿卡领菜·已达门槛",render:()=> <SourceFloor name="figma-header-38935"/>},{name:"figma-header-92391",label:"满减·未达门槛",render:()=> <SourceFloor name="figma-header-92391"/>},{name:"figma-header-92390",label:"满减·已达门槛",render:()=> <SourceFloor name="figma-header-92390"/>},{name:"figma-header-139349",label:"满折·未达门槛",render:()=> <SourceFloor name="figma-header-139349"/>},{name:"figma-header-139355",label:"满折·已达门槛",render:()=> <SourceFloor name="figma-header-139355"/>},{name:"figma-header-139393",label:"返券·未达门槛",render:()=> <SourceFloor name="figma-header-139393"/>},{name:"figma-header-139399",label:"返券·已达门槛",render:()=> <SourceFloor name="figma-header-139399"/>},{name:"figma-header-139613",label:"满赠·未达门槛",render:()=> <SourceFloor name="figma-header-139613"/>},{name:"figma-header-139619",label:"满减·已达门槛",render:()=> <SourceFloor name="figma-header-139619"/>},{name:"figma-header-139481",label:"换购·未达门槛",render:()=> <SourceFloor name="figma-header-139481"/>},{name:"figma-header-139487",label:"换购·已达门槛",render:()=> <SourceFloor name="figma-header-139487"/>},{name:"figma-header-139525",label:"2件88元·未达门槛",render:()=> <SourceFloor name="figma-header-139525"/>},{name:"figma-header-139531",label:"2件88元·已达门槛",render:()=> <SourceFloor name="figma-header-139531"/>},{name:"figma-header-139569",label:"组合随心配·未达门槛",render:()=> <SourceFloor name="figma-header-139569"/>},{name:"figma-header-139575",label:"组合随心配·已达门槛",render:()=> <SourceFloor name="figma-header-139575"/>},{name:"figma-header-139437",label:"多买优惠·未达门槛",render:()=> <SourceFloor name="figma-header-139437"/>},{name:"figma-header-139443",label:"多买优惠·已达门槛",render:()=> <SourceFloor name="figma-header-139443"/>},{name:"figma-floor-147476",label:"总价满赠·有效",render:()=> <SourceFloor name="figma-floor-147476"/>},{name:"figma-floor-147477",label:"总价满赠·未达门槛",render:()=> <SourceFloor name="figma-floor-147477"/>},{name:"figma-floor-157487",label:"总价满赠·已赠完",render:()=> <SourceFloor name="figma-floor-157487"/>},{name:"figma-floor-147475",label:"总价满赠·多种赠完",render:()=> <SourceFloor name="figma-floor-147475"/>},{name:"figma-floor-34682",label:"赠品券·未达门槛",render:()=> <SourceFloor name="figma-floor-34682"/>},{name:"figma-floor-20644",label:"赠品券·已获得赠品",render:()=> <SourceFloor name="figma-floor-20644"/>},{name:"figma-floor-33725",label:"盲盒·有效",render:()=> <SourceFloor name="figma-floor-33725"/>},{name:"figma-floor-33727",label:"盲盒·未达门槛",render:()=> <SourceFloor name="figma-floor-33727"/>},{name:"figma-floor-33726",label:"盲盒·抢光了",render:()=> <SourceFloor name="figma-floor-33726"/>},{name:"figma-floor-26659",label:"免费菜·有效",render:()=> <SourceFloor name="figma-floor-26659"/>},{name:"figma-floor-38929",label:"免费菜·未达门槛",render:()=> <SourceFloor name="figma-floor-38929"/>},{name:"figma-floor-161367",label:"单品买赠·有效",render:()=> <SourceFloor name="figma-floor-161367"/>},{name:"figma-floor-161366",label:"单品买赠·未达门槛",render:()=> <SourceFloor name="figma-floor-161366"/>},{name:"figma-floor-161365",label:"单品买赠·多件",render:()=> <SourceFloor name="figma-floor-161365"/>},{name:"figma-floor-158560",label:"总价换购·未达门槛",render:()=> <SourceFloor name="figma-floor-158560"/>},{name:"figma-floor-158559",label:"总价换购·有效",render:()=> <SourceFloor name="figma-floor-158559"/>},{name:'empty',label:'购物车为空（空态）',render:()=>cartItemGroupBlock.render(cartItemGroupBlock.props.parse({title:'购物车',items:[],expiredItems:[],emptyState:{image:placeholderImage('空购物车',200,200),message:'购物车还是空的，快去加购吧',actionLabel:'去逛逛'}}),{id:'cart-item-group-empty',emit:()=>{},handler:()=>undefined})}]
