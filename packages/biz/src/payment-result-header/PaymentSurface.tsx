import type {ReactNode} from 'react'
import {vars} from '@ddmc-ds/tokens'
import {StatusBar} from '@ddmc-ds/ui'
import {PaymentSceneBackground} from '../payment-scene-background/PaymentSceneBackground.js'
export function PaymentSurface({member=false,children}:{member?:boolean;children:ReactNode}){return <div data-theme="light" className="relative isolate" style={{width:vars.layout.screen.width,backgroundColor:vars.color.bg.page}}><div className="absolute inset-x-0 top-0" style={{zIndex:vars.z.base}}><PaymentSceneBackground variant={member?'member':'guest'}/></div><div className="relative"><StatusBar theme={member?'light':'dark'}/>{children}</div></div>}
