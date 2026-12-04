import type {ReactNode} from 'react'
import {vars} from '@ddmc-ds/tokens'
export function PaymentModuleDemo({member=false,inset=false,children}:{member?:boolean;inset?:boolean;children:ReactNode}){return <div data-theme="light" className={inset?'p-9':'py-9'} style={{width:vars.layout.screen.width,flexShrink:0,background:member?vars.gradient.memberGreenDeep:vars.color.bg.card}}>{children}</div>}
