import type { CartSessionLine } from '../cart-session.js'
import { toCents, formatCents } from '../cart-settle-bar/index.js'
/** 门槛只由已勾选、可结算的普通商品贡献；赠品及换购品不为自身提供资格。 */
export function exchangeProgress(lines: Record<string, CartSessionLine>, quantities: Record<string, number>, checkedIds: readonly string[], minimumAmount: number) {
  const checked = new Set(checkedIds)
  const amount = Object.values(lines).reduce((sum, line) => {
    if (line.gift || line.exchangeGroup || line.variant === 'attached' || line.available === false || line.eligible === false || !checked.has(line.id)) return sum
    return sum + toCents(line.price) * (quantities[line.id] ?? line.quantity)
  }, 0)
  const remaining = Math.max(0, toCents(minimumAmount.toFixed(2)) - amount)
  return { eligible: remaining === 0, remaining: formatCents(remaining).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1'), qualifyingCents: amount }
}
