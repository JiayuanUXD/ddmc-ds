import {vars} from '@ddmc-ds/tokens'
import type {Demo} from '@ddmc-ds/ui'
import {PaymentSceneBackground} from './PaymentSceneBackground.js'
export const demos:Demo[]=[{name:'default',label:'普通用户场景背景',render:()=> <div data-theme="light" style={{width:vars.layout.screen.width,flexShrink:0}}><PaymentSceneBackground/></div>},{name:'member',label:'会员场景背景',render:()=> <div data-theme="light" style={{width:vars.layout.screen.width,flexShrink:0}}><PaymentSceneBackground variant="member"/></div>}]
