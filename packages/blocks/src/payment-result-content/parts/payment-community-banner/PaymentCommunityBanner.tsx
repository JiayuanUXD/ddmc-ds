import {vars} from '@ddmc-ds/tokens'
import {OptionalPressable} from '@ddmc-ds/ui'
import {componentMarkers} from '@ddmc-ds/ui/contracts'
import {paymentCommunityBannerMeta} from './payment-community-banner.meta.js'
export interface PaymentCommunityBannerProps {image?:string;alt?:string;onPress?:()=>void}
export function PaymentCommunityBanner({image,alt='加入叮咚福利群，领取优惠券',onPress}:PaymentCommunityBannerProps){return <OptionalPressable {...componentMarkers(paymentCommunityBannerMeta)} onPress={image?onPress:undefined} aria-label={image?alt:undefined} className="relative block w-full p-0 bg-transparent rounded-card overflow-hidden" style={{height:vars.paymentCommunityBanner.height}}>{image&&<img src={image} alt={alt} className="block w-full h-full object-cover"/>}</OptionalPressable>}
