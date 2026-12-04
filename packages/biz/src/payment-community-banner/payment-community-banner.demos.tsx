import {PaymentInteractionExample} from '../payment-result-header/PaymentInteractionExample.js'
import {vars} from '@ddmc-ds/tokens'
import type {Demo} from '@ddmc-ds/ui'
import {PaymentCommunityBanner} from './PaymentCommunityBanner.js'
import artwork from '../payment-result-header/assets/community-banner.jpg'
export const demos:Demo[]=[{name:'empty',label:'未配置图片·空资源位',render:()=> <PaymentCommunityBanner/>},{name:'default',label:'进群领取·静态展示',render:()=> <div data-theme="light" className="p-9" style={{width:vars.layout.screen.width,flexShrink:0}}><PaymentCommunityBanner image={artwork}/></div>},{name:'wired',label:'回调交互预览',render:()=> <PaymentInteractionExample><PaymentCommunityBanner image={artwork} onPress={()=>'进入叮咚福利群'}/></PaymentInteractionExample>}]
