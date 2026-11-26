import {vars} from '@ddmc-ds/tokens'
import {Icon,OptionalPressable,Tag} from '@ddmc-ds/ui'
export function CartActivityHeader({label,description,actionText,onPress,divider=true,tone='promotion'}:{label:string;description:string;actionText?:string;onPress?:()=>void;divider?:boolean;tone?:'promotion'|'member'}){
 // 免费菜源稿8437:38938为#178931；按项目一致性规则复用会员主色，避免误用品牌绿。
 return <div data-part="cart-activity-header" className="relative z-sticky" style={{paddingLeft:vars.space['9']}}><div className={`flex items-center ${divider?'border-b border-divider':''}`} style={{padding:vars.space['9'],paddingLeft:0,gap:vars.space['9'],borderBottomWidth:vars.size['0-5']}}>
  <div className="flex flex-1 min-w-0 items-center" style={{gap:vars.space['3']}}><Tag variant="solid" color="red" tone={tone==='member'?{bg:'color.member.default',text:'color.text.inverse'}:undefined} size="14" className="shrink-0"><span style={{font:vars.text.header['10']}}>{label}</span></Tag><span className="type-standard-12 text-primary">{description}</span></div>
  {actionText&&<OptionalPressable onPress={onPress} className="relative z-sticky hit-area-min-s inline-flex shrink-0 items-center text-brand type-standard-12 bg-transparent p-0 text-left" style={{gap:vars.space['3']}}>{actionText}<Icon name="Right 2" size={12}/></OptionalPressable>}
 </div></div>
}
