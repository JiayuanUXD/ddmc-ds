import {vars} from '@ddmc-ds/tokens'
import {componentMarkers} from '@ddmc-ds/ui/contracts'
import {ProductCard,type ProductCardProps} from '../product-card/ProductCard.js'
import {cartRecommendationsMeta} from './cart-recommendations.meta.js'
export interface CartRecommendationsProps {title?:string;items:ProductCardProps[];onItemPress?:(payload:{index:number})=>void;onCartPress?:(payload:{index:number})=>void}
/** 购物车推荐只组合通用商品卡，推荐结果和加购动作由业务提供。 */
export function CartRecommendations({title='猜你喜欢',items,onItemPress,onCartPress}:CartRecommendationsProps){return <section {...componentMarkers(cartRecommendationsMeta)}><div className="flex items-center type-standard-14 text-secondary" style={{gap:vars.space['9'],paddingBottom:vars.space['9']}}><span className="flex-1 border-b border-divider"/><span>{title}</span><span className="flex-1 border-b border-divider"/></div><div className="grid grid-cols-2" style={{gap:vars.space['9']}}>{items.map((item,index)=><ProductCard key={index} {...item} layout="double-col" titleLines={2} onPress={onItemPress?()=>onItemPress({index}):undefined} onCartPress={onCartPress?()=>onCartPress({index}):undefined}/>)}</div></section>}
