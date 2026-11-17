import {cartSettleSourceExamples,cartHintSourceExamples} from './source-examples.js'
import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { cartSettleBarBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '正常结算态',
    render: () => {
      const ctx = demoBlockContext('cart-settle-bar-demo-default')
      return cartSettleBarBlock.render(
        {
          allChecked: true,
          totalPrice: '72.60',
          discountDesc: '已减¥18.10',
          selectedCount: 3,
          disabled: false,
        },
        ctx,
      )
    },
  },
  {
    name: 'empty',
    label: '未选中禁用态',
    render: () => {
      const ctx = demoBlockContext('cart-settle-bar-demo-empty')
      return cartSettleBarBlock.render(
        {
          allChecked: false,
          totalPrice: '0.00',
          selectedCount: 0,
          disabled: true,
        },
        ctx,
      )
    },
  },
  {
    // 接手 T7：传 items/quantities/checkedIds，合计、已减、件数、全选由组件按整数分计算（只勾了 c1：¥17.80、已减¥7.80、2 件）
    name: 'computed',
    label: '按商品实时计算',
    render: () => {
      const ctx = demoBlockContext('cart-settle-bar-demo-computed')
      return cartSettleBarBlock.render(
        cartSettleBarBlock.props.parse({
          items: [
            { id: 'c1', price: '8.90', originPrice: '12.80' },
            { id: 'c2', price: '19.90', originPrice: '20.89' },
          ],
          quantities: { c1: 2, c2: 1 },
          checkedIds: ['c1'],
        }),
        ctx,
      )
    },
  },
  {name:'enumeration',label:'凑单助手与免配送费',render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleBarBlock.variants!.find(v=>v.name==='enumeration')!.props),{id:'settle-enumeration',emit:()=>{},handler:()=>undefined})},
{name:"figma-86174",label:"未选·基础免配",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86174")!.props),{id:"figma-86174",emit:()=>{},handler:()=>undefined})},{name:"figma-86197",label:"未选·新人",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86197")!.props),{id:"figma-86197",emit:()=>{},handler:()=>undefined})},{name:"figma-86220",label:"未选·用券",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86220")!.props),{id:"figma-86220",emit:()=>{},handler:()=>undefined})},{name:"figma-86243",label:"未选·追加",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86243")!.props),{id:"figma-86243",emit:()=>{},handler:()=>undefined})},{name:"figma-86266",label:"未选·会员",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86266")!.props),{id:"figma-86266",emit:()=>{},handler:()=>undefined})},{name:"figma-86289",label:"单权益·基础免配",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86289")!.props),{id:"figma-86289",emit:()=>{},handler:()=>undefined})},{name:"figma-86323",label:"单权益·追加免配",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86323")!.props),{id:"figma-86323",emit:()=>{},handler:()=>undefined})},{name:"figma-86358",label:"单权益·会员免配",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86358")!.props),{id:"figma-86358",emit:()=>{},handler:()=>undefined})},{name:"figma-86390",label:"多权益·免配",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86390")!.props),{id:"figma-86390",emit:()=>{},handler:()=>undefined})},{name:"figma-86425",label:"单权益·新人免配",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86425")!.props),{id:"figma-86425",emit:()=>{},handler:()=>undefined})},{name:"figma-86457",label:"单权益·新人付费",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86457")!.props),{id:"figma-86457",emit:()=>{},handler:()=>undefined})},{name:"figma-86490",label:"单权益·会员付费",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86490")!.props),{id:"figma-86490",emit:()=>{},handler:()=>undefined})},{name:"figma-86523",label:"多权益·付费",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86523")!.props),{id:"figma-86523",emit:()=>{},handler:()=>undefined})},{name:"figma-86559",label:"会员权益今日用完",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86559")!.props),{id:"figma-86559",emit:()=>{},handler:()=>undefined})},{name:"figma-86591",label:"单权益·券免配",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86591")!.props),{id:"figma-86591",emit:()=>{},handler:()=>undefined})},{name:"figma-86623",label:"单权益·用券付费",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86623")!.props),{id:"figma-86623",emit:()=>{},handler:()=>undefined})},{name:"figma-86656",label:"单权益·基础付费",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86656")!.props),{id:"figma-86656",emit:()=>{},handler:()=>undefined})},{name:"figma-86689",label:"单权益·追加付费",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86689")!.props),{id:"figma-86689",emit:()=>{},handler:()=>undefined})},{name:"figma-86722",label:"无权益·付费",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartSettleSourceExamples.find(v=>v.name==="figma-86722")!.props),{id:"figma-86722",emit:()=>{},handler:()=>undefined})},{name:"hint-unselected",label:"未勾选·可用优惠券",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartHintSourceExamples.find(v=>v.name==="hint-unselected")!.props),{id:"hint-unselected",emit:()=>{},handler:()=>undefined})},{name:"hint-shipping",label:"凑配送费",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartHintSourceExamples.find(v=>v.name==="hint-shipping")!.props),{id:"hint-shipping",emit:()=>{},handler:()=>undefined})},{name:"hint-activity",label:"凑活动",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartHintSourceExamples.find(v=>v.name==="hint-activity")!.props),{id:"hint-activity",emit:()=>{},handler:()=>undefined})},{name:"hint-coupon",label:"凑优惠券",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartHintSourceExamples.find(v=>v.name==="hint-coupon")!.props),{id:"hint-coupon",emit:()=>{},handler:()=>undefined})},{name:"hint-newcomer",label:"凑新人券",render:()=>cartSettleBarBlock.render(cartSettleBarBlock.props.parse(cartHintSourceExamples.find(v=>v.name==="hint-newcomer")!.props),{id:"hint-newcomer",emit:()=>{},handler:()=>undefined})},]
