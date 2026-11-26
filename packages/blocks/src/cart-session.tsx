import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { CartProductCard, CartGiftCard, type CartProductCardProps, type CartGiftCardProps } from '@ddmc-ds/biz'

export interface CartSessionLine extends CartProductCardProps { id: string; gift?: boolean; exchangeGroup?: string }
interface CartState { lines: Record<string, CartSessionLine>; quantities: Record<string, number>; checkedIds: string[]; addedIds: string[] }
const initial: CartState = { lines: {}, quantities: {}, checkedIds: [], addedIds: [] }
const selectable = (line: CartSessionLine) => line.available !== false && line.eligible !== false
export function addCartProduct(state: CartState, product: Omit<CartSessionLine, 'id' | 'quantity' | 'checked'>): CartState {
  // 同款相同售价合并数量；不同业务报价保持独立行，不能把换购价套给普通品。
  const existing = Object.values(state.lines).find(line => !line.gift && !line.exchangeGroup && line.variant !== 'attached' && selectable(line) && line.title === product.title && line.image === product.image && Number(line.price) === Number(product.price) && (line.unit ?? '/份') === (product.unit ?? '/份'))
  const id = existing?.id ?? `added-${state.addedIds.length + 1}`
  const line = existing ?? { ...product, id, quantity: 0, checked: true, available: true }
  return { lines: { ...state.lines, [id]: line }, quantities: { ...state.quantities, [id]: Math.min(999, (state.quantities[id] ?? line.quantity) + 1) }, checkedIds: Array.from(new Set([...state.checkedIds, id])), addedIds: existing ? state.addedIds : [...state.addedIds, id] }
}
interface CartSession extends CartState {
  register: (line: CartSessionLine) => void
  check: (id: string, checked: boolean) => void
  quantity: (id: string, value: number) => void
  checkAll: (checked: boolean) => void
  quantityFor: (product: {title:string;image:string;price:string;unit?:string}) => number
  add: (product: Omit<CartSessionLine, 'id' | 'quantity' | 'checked'>) => void
}
const Context = createContext<CartSession | null>(null)
export const useCartSession = () => useContext(Context)
export function CartSessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CartState>(initial)
  const register = useCallback((line: CartSessionLine) => setState(previous => {
    const old = previous.lines[line.id]
    if (old && JSON.stringify(old) === JSON.stringify(line)) return previous
    const selected = selectable(line) && (old ? previous.checkedIds.includes(line.id) || !selectable(old) : line.checked)
    return { ...previous, lines: { ...previous.lines, [line.id]: line }, quantities: { ...previous.quantities, [line.id]: previous.quantities[line.id] ?? line.quantity }, checkedIds: selected ? Array.from(new Set([...previous.checkedIds, line.id])) : previous.checkedIds.filter(id => id !== line.id) }
  }), [])
  const check = useCallback((id: string, checked: boolean) => setState(previous => {
    if (!previous.lines[id] || !selectable(previous.lines[id])) return previous
    return { ...previous, checkedIds: checked ? Array.from(new Set([...previous.checkedIds, id])) : previous.checkedIds.filter(key => key !== id) }
  }), [])
  const quantity = useCallback((id: string, value: number) => setState(previous => ({ ...previous, quantities: { ...previous.quantities, [id]: Math.max(1, Math.min(999, value)) } })), [])
  const checkAll = useCallback((checked: boolean) => setState(previous => ({ ...previous, checkedIds: checked ? Object.values(previous.lines).filter(line => selectable(line) && (previous.quantities[line.id] ?? line.quantity) > 0).map(line => line.id) : [] })), [])
  const add = useCallback((product: Omit<CartSessionLine, 'id' | 'quantity' | 'checked'>) => setState(previous => addCartProduct(previous, product)), [])
  const value = useMemo(() => ({ ...state, register, check, quantity, checkAll, add, quantityFor:(product:{title:string;image:string;price:string;unit?:string})=>{const line=Object.values(state.lines).find(line=>!line.gift&&!line.exchangeGroup&&line.variant!=='attached'&&selectable(line)&&line.title===product.title&&line.image===product.image&&line.price===product.price);return line?(state.quantities[line.id]??line.quantity):0} }), [state, register, check, quantity, checkAll, add])
  return <Context.Provider value={value}>{children}</Context.Provider>
}
export function CartSessionProduct({ id, exchangeGroup, ...props }: CartProductCardProps & { id?: string; exchangeGroup?: string }) {
  const session = useCartSession()
  const { register } = session ?? {}
  useEffect(() => { if (id && register) register({ ...props, id, exchangeGroup }) }, [id, exchangeGroup, register, props.title, props.image, props.price, props.originPrice, props.unit, props.quantity, props.checked, props.available, props.eligible])
  if (!session || !id) return <CartProductCard {...props} />
  return <div data-cart-line-id={id}><CartProductCard {...props} quantity={session.quantities[id] ?? props.quantity} checked={session.lines[id] ? session.checkedIds.includes(id) : props.checked}
    onCheckChange={({ checked }) => session.check(id, checked)} onQuantityChange={({ value }) => session.quantity(id, value)} /></div>
}
export function CartSessionGift({ id, ...props }: CartGiftCardProps & { id?: string }) {
  const session = useCartSession()
  const { register } = session ?? {}
  useEffect(() => { if (id && register) register({ id, title: props.title, image: props.image, price: '0', quantity: 1, checked: props.checked ?? false, available: props.available !== false && props.selectable !== false, eligible: props.eligible, gift: true }) }, [id, register, props.title, props.image, props.checked, props.eligible])
  return <CartGiftCard {...props} checked={session && id && session.lines[id] ? session.checkedIds.includes(id) : props.checked}
    onCheckChange={session && id ? ({ checked }) => session.check(id, checked) : props.onCheckChange} />
}
