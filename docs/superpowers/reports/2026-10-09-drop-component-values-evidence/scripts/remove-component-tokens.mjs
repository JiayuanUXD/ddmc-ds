// 从 packages/tokens/src/component/<组>.json 里删掉给定路径的组件值，按文本删除对应的那一段（保留其余部分原有的排版，
// 不整份重新序列化）；组里删空了就删掉整个文件（用 git rm 提交）。删除后用 JSON.parse 复核：被删的路径确实没了，其余条目一字不差。
// 用法（工作树根）：node <本文件> <清单文件>（每行一个路径，可带「|--css-var」后缀；空行与 # 开头的行忽略）
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'

const paths = readFileSync(process.argv[2], 'utf8').split('\n').map((l) => l.split('|')[0].trim()).filter((l) => l && !l.startsWith('#'))
const byGroup = new Map()
for (const p of paths) {
  const group = p.split('.')[0]
  if (!byGroup.has(group)) byGroup.set(group, [])
  byGroup.get(group).push(p)
}

/** 从 text[start]（必须是 `{`）开始找与之配对的 `}` 的下标，跳过字符串里的括号 */
function matchBrace(text, start) {
  let depth = 0
  let inString = false
  for (let i = start; i < text.length; i++) {
    const c = text[i]
    if (inString) {
      if (c === '\\') i++
      else if (c === '"') inString = false
      continue
    }
    if (c === '"') inString = true
    else if (c === '{') depth++
    else if (c === '}') {
      depth--
      if (depth === 0) return i
    }
  }
  throw new Error('括号不配对')
}

/** 从 text[start]（必须是 `"`）开始读一个 JSON 字符串，返回结束引号的下标（处理转义） */
function stringEnd(text, start) {
  for (let i = start + 1; i < text.length; i++) {
    if (text[i] === '\\') i++
    else if (text[i] === '"') return i
  }
  throw new Error('字符串没有结束')
}

/** 在 [from, to) 范围里找某一层对象（from 处是它的 `{`）的直接成员 "key": { … }，返回键与值在文本里的位置 */
function findMember(text, from, to, key) {
  let depth = 0
  for (let i = from; i < to; i++) {
    const c = text[i]
    if (c === '{') depth++
    else if (c === '}') depth--
    else if (c === '"') {
      const end = stringEnd(text, i)
      const after = text.slice(end + 1).match(/^\s*:\s*/)
      if (depth === 1 && after && JSON.parse(text.slice(i, end + 1)) === key) {
        const valueStart = end + 1 + after[0].length
        if (text[valueStart] !== '{') throw new Error(`${key} 的值不是对象`)
        return { keyStart: i, valueStart, valueEnd: matchBrace(text, valueStart) }
      }
      i = end
    }
  }
  return undefined
}

function removeMember(text, objStart, objEnd, key) {
  const m = findMember(text, objStart, objEnd + 1, key)
  if (!m) throw new Error(`找不到 ${key}`)
  // 成员前面：行首缩进；后面：可能的逗号。前一个成员后面的逗号在「被删的是最后一个成员」时要去掉
  let start = text.lastIndexOf('\n', m.keyStart) + 1
  let end = m.valueEnd + 1
  const tail = text.slice(end).match(/^\s*,/)
  if (tail) end += tail[0].length
  else {
    // 是最后一个成员：去掉前一个成员后面的逗号
    const before = text.slice(0, start).replace(/,\s*$/, (s) => s.slice(1))
    const removedComma = text.slice(0, start).length - before.length
    text = before + text.slice(start)
    start -= removedComma
    end -= removedComma
  }
  // 连带删掉这一行的换行
  const lineEnd = text.indexOf('\n', end)
  const rest = text.slice(end, lineEnd + 1)
  if (/^\s*$/.test(rest)) end = lineEnd + 1
  return text.slice(0, start) + text.slice(end)
}

for (const [group, list] of byGroup) {
  const file = `packages/tokens/src/component/${group}.json`
  if (!existsSync(file)) throw new Error(`没有 ${file}`)
  const original = readFileSync(file, 'utf8')
  const expected = JSON.parse(original)
  let text = original
  for (const path of list) {
    const segs = path.split('.')
    if (segs.length !== 2) throw new Error(`只处理两段路径：${path}`)
    const groupMember = findMember(text, text.indexOf('{'), text.length, group)
    text = removeMember(text, groupMember.valueStart, groupMember.valueEnd, segs[1])
    delete expected[group][segs[1]]
  }
  const remaining = Object.keys(expected[group]).filter((k) => !k.startsWith('$'))
  if (remaining.length === 0) {
    rmSync(file)
    console.log(`删除文件 ${file}（${list.length} 条：${list.join('、')}）`)
    continue
  }
  if (!isDeepStrictEqual(JSON.parse(text), expected)) throw new Error(`${file}：文本删除后的内容与预期不一致`)
  writeFileSync(file, text)
  console.log(`改写 ${file}：删 ${list.length} 条（${list.join('、')}）`)
}
