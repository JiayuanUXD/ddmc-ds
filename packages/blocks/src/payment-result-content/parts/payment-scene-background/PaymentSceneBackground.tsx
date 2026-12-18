import {componentMarkers} from '@ddmc-ds/ui/contracts'
import {paymentSceneBackgroundMeta} from './payment-scene-background.meta.js'
import guest from '../payment-result-header/assets/scene-guest.jpg'
import member from '../payment-result-header/assets/scene-member.jpg'
export interface PaymentSceneBackgroundProps {variant?:'guest'|'member'}
export function PaymentSceneBackground({variant='guest'}:PaymentSceneBackgroundProps){return <div {...componentMarkers(paymentSceneBackgroundMeta)} aria-hidden className="w-full pointer-events-none"><img src={variant==='member'?member:guest} alt="" className="block w-full h-auto"/></div>}
