import {cartNavigationContract,cartBenefitCardContract} from '@ddmc-ds/biz/contracts'
import { z } from 'zod'
import { blockDef } from '../define.js'

export const cartHeaderProps = z.object({
  stickyNavigation:z.boolean().optional().meta({label:'上滑吸附单行导航',description:'仅页面滚动时启用；展开地址与会员条随内容滚动'}),
  transparentBackground:z.boolean().optional().meta({label:'透明头部背景',description:'使用页面顶部背景图时开启'}),
  showShippingNotice:z.boolean().optional().meta({label:'显示免配送费提示条'}),
  showBenefit:z.boolean().optional().meta({label:'显示会员权益卡'}),
  benefit:cartBenefitCardContract.props.optional().meta({label:"权益卡数据"}),
  navigation:cartNavigationContract.props.optional().meta({label:'顶部导航',description:'复用导航组件公开属性，包含购物车/我常买、吸顶和引导状态'}),
  siteName: z.string().meta({ label: '站点名称', description: '当前配送站点，如“长宁站”' }),
  deliveryNotice: z.string().meta({ label: '配送时效', description: '如“最快29分钟送达”' }),
  freeShippingThreshold: z.number().meta({ label: '免运费门槛', description: '元，如 39' }),
  // 接手 T8（T7 评审 Minor 1）：传了 items 时当前金额按 quantities/checkedIds 实时计算，currentAmount 不再起作用，可以不传
  currentAmount: z.number().optional().meta({ label: '当前已选金额', description: '元，如 28.5；传了 items 时不起作用；都不传按 0 算' }),
  notice: z.string().optional().meta({
    label: '运费提示文案',
    description: '如“还差 10.5 元免配送费”；不传或传了 items 时由组件按整数分算出「还差 X 元免配送费」/「已免配送费」',
  }),
  extraTip: z.string().optional().meta({ label: '附加说明', description: '如“自营生鲜满39元免基础运费”' }),
  items: z
    .array(
      z.object({
        id: z.string().meta({ label: '商品 ID' }),
        price: z.string().meta({ label: '售价，如 8.90' }),
      }),
    )
    .optional()
    .meta({ label: '参与计算的商品', description: '传了就按 quantities/checkedIds 实时计算当前金额与差额（与 CartSettleBar 绑定同一组数据）' }),
  quantities: z
    .record(z.string(), z.number().int().min(0))
    .optional()
    .meta({ label: '各商品数量', description: '商品 id → 数量；没写的商品按 1 件算（与 CartSettleBar 相同）。与 CartItemGroup 绑定同一个页面变量' }),
  checkedIds: z
    .array(z.string())
    .optional()
    .meta({ label: '已勾选的商品 id', description: '不传视为都没勾选。与 CartItemGroup 绑定同一个页面变量' }),
})

export const cartHeaderDef = blockDef({
  name: 'CartHeader',
  label: '购物车头部提示',
  version: '1.0.0',
  status: 'draft',
  summary: '购物车顶部站点配送时效提示与满额免运费凑单进度栏',
  source: 'packages/blocks/src/cart-header',
  props: cartHeaderProps,
  slots: ['content'],
  events: [
    {name:'cartTabPress',label:'返回购物车页签'},{name:'menuClose',label:'关闭管理菜单'},{name:'menuSelect',label:'选择管理菜单',payload:z.object({key:z.string().meta({label:'操作标识'})})},{name:'guidePress',label:'点击引导气泡'},

    {name:'benefitPress',label:'查看购物车权益'},
    {name:'benefitClose',label:'关闭开卡提示'},
    {name:'frequentPress',label:'点击我常买'},
    {name:'couponPress',label:'点击优惠券'},
    {name:'managePress',label:'点击管理'},
    {
      name: 'sitePress',
      label: '点击配送站点',
      payload: z.object({
        siteName: z.string().meta({ label: '当前站点名称' }),
      }),
    },
    {
      name: 'addMorePress',
      label: '点击去凑单',
      payload: z.object({
        neededAmount: z.number().meta({ label: '还需凑单金额' }),
      }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '未达免运费门槛',
      props: {
        siteName: '叮咚长宁站',
        deliveryNotice: '最快29分钟送达',
        freeShippingThreshold: 39,
        currentAmount: 28.5,
        notice: '还差 10.5 元免配送费',
        extraTip: '自营商品满39元免基础运费',
      },
    },
    {
      name: 'free',
      label: '已达免运费门槛',
      props: {
        siteName: '叮咚长宁站',
        deliveryNotice: '最快29分钟送达',
        freeShippingThreshold: 39,
        currentAmount: 45.0,
        notice: '已享免运费优惠',
      },
    },
    {
      // 接手 T8（T7 评审 Minor 1）：按商品实时计算。只勾了 c1（8.90 × 2 = 17.80），门槛 39 → 还差 39.00 − 17.80 = 21.20 元
      name: 'computed',
      label: '按商品实时计算差额',
      props: {
        siteName: '叮咚长宁站',
        deliveryNotice: '最快29分钟送达',
        freeShippingThreshold: 39,
        extraTip: '自营生鲜满39元免基础运费',
        items: [
          { id: 'c1', price: '8.90' },
          { id: 'c2', price: '19.90' },
        ],
        quantities: { c1: 2, c2: 1 },
        checkedIds: ['c1'],
      },
    },
    {
      // 多状态：不传 benefit（真实页面给的是 guest + 已省 10.26），只有配送信息。
      // 带导航与会员条的两个变体没有补：真实页面配置下十几个可交互目标热区不达标或互相重叠，待设计负责人决定
      name: 'no-benefit',
      label: '无权益条',
      props: {
        siteName: '叮咚长宁站',
        deliveryNotice: '最快29分钟送达',
        freeShippingThreshold: 39,
        currentAmount: 45.0,
        notice: '已享免运费优惠',
        extraTip: '自营生鲜满39元免基础运费',
      },
    },
  ],
})

export default cartHeaderDef
