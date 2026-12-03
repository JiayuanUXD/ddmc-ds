import postcss, { type AtRule, type Node, type Rule } from 'postcss'

const TAILWIND_LAYERS = new Set(['properties', 'theme', 'base', 'components', 'utilities'])
const SKIPPED_AT_RULES = new Set(['font-face', 'keyframes', '-webkit-keyframes', 'property'])

const ROOT_BODY_RE = /^(?::root|html)(?:\s*>\s*|\s+)body(?=$|[\s>+~.#[:])/
const ROOT_PREFIX_RE = /^(?::root|:host|html|body)(?=$|[\s>+~.#[:])/
const DATA_THEME_PREFIX_RE = /^\[data-theme(?=[=\s\]~|^$*])/

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Rename Tailwind cascade layers (`properties`, `theme`, `base`, `components`, `utilities`)
 * to `ddmc-*` so SDK layers never merge or collide with host app Tailwind layers.
 */
function renameLayerParams(params: string): string {
  if (!params.trim()) return params
  return params
    .split(',')
    .map((part) => {
      const trimmed = part.trim()
      if (!trimmed) return part
      const dotIdx = trimmed.indexOf('.')
      const head = dotIdx === -1 ? trimmed : trimmed.slice(0, dotIdx)
      const tail = dotIdx === -1 ? '' : trimmed.slice(dotIdx)
      const renamed = TAILWIND_LAYERS.has(head) ? `ddmc-${head}${tail}` : trimmed
      return part.replace(trimmed, renamed)
    })
    .join(',')
}

/**
 * Skip selector rewriting inside `@font-face`, `@keyframes`, `@-webkit-keyframes`, `@property`,
 * or inside nested CSS rules whose outer rule already carries the scope prefix.
 */
function shouldSkipRule(rule: Rule): boolean {
  let parent: Node | undefined = rule.parent as Node | undefined
  while (parent) {
    if (parent.type === 'rule') return true
    if (parent.type === 'atrule' && SKIPPED_AT_RULES.has((parent as AtRule).name.toLowerCase())) {
      return true
    }
    parent = parent.parent as Node | undefined
  }
  return false
}

function rewriteSelector(rawSelector: string, scopeClass: string, alreadyScopedRe: RegExp): string[] {
  const sel = rawSelector.trim()
  if (!sel) return []

  if (alreadyScopedRe.test(sel)) {
    return [sel]
  }
  if (ROOT_BODY_RE.test(sel)) {
    return [sel.replace(ROOT_BODY_RE, `${scopeClass}${scopeClass}`)]
  }
  if (ROOT_PREFIX_RE.test(sel)) {
    return [sel.replace(ROOT_PREFIX_RE, scopeClass)]
  }
  if (DATA_THEME_PREFIX_RE.test(sel)) {
    return [`${scopeClass}${sel}`, `${scopeClass} ${sel}`]
  }
  return [`${scopeClass} ${sel}`]
}

/**
 * Isolate SDK stylesheet inside `scopeClass` (default `.ddmc-canvas-root`) using PostCSS AST
 * so host Tailwind v4 layers and global selectors (`a`, `html`, `body`, `:root`, `*`, `.bg-card`)
 * never collide with the host application.
 */
export function scopeSdkCss(css: string, scopeClass = '.ddmc-canvas-root'): string {
  const root = postcss.parse(css)
  const alreadyScopedRe = new RegExp(`^${escapeRegExp(scopeClass)}(?=$|[\\s>+~.#[:])`)

  root.walkAtRules('layer', (atRule) => {
    atRule.params = renameLayerParams(atRule.params)
  })

  root.walkRules((rule) => {
    if (shouldSkipRule(rule)) return
    const rewritten: string[] = []
    for (const sel of rule.selectors) {
      rewritten.push(...rewriteSelector(sel, scopeClass, alreadyScopedRe))
    }
    if (rewritten.length > 0) {
      rule.selectors = [...new Set(rewritten)]
    }
  })

  return root.toString()
}
