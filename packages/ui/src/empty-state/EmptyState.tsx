import {vars} from '@ddmc-ds/tokens'
import {Button} from '../button/Button.js'
import {componentMarkers} from '../contract/index.js'
import {emptyStateMeta} from './empty-state.meta.js'
export interface EmptyStateProps {image:string;message:string;actionLabel?:string;onPress?:()=>void}
/** 通用空态结构；业务通过文案、插画与操作输入表达具体场景。 */
export function EmptyState({image,message,actionLabel,onPress}:EmptyStateProps){return <div {...componentMarkers(emptyStateMeta)} className="bg-card rounded-card flex flex-col items-center" style={{gap:vars.emptyState.sectionGap,paddingBottom:vars.emptyState.sectionGap}}><div className="flex flex-col items-center"><img src={image} alt="" className="object-contain" style={{width:vars.emptyState.imageSize,height:vars.emptyState.imageSize}}/><span className="type-standard-14 text-tertiary text-center">{message}</span></div>{actionLabel&&<div style={{width:vars.emptyState.actionWidth}}><Button size="xlarge" fullWidth onPress={onPress}>{actionLabel}</Button></div>}</div>}
