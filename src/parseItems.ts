import type { ParsedItem } from './api/types'

export interface ParseResult {
  items: ParsedItem[]
  /** 有內容但找不到價格的行（標題、說明、電話等），讓使用者知道哪些被略過 */
  skipped: string[]
}

const FULLWIDTH: Record<string, string> = { '＄': '$', '　': ' ', '＋': '+' }

/** 全形數字、全形錢號、全形空白轉半形；品名裡的其他全形字（｜、：、括號）保留原樣。 */
const normalize = (s: string) =>
  s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[＄　＋]/g, (c) => FULLWIDTH[c])

// 明確標示的價格：$100、NT$100、+$110、100元、+110元
const MARKED = /(?:NT\$|NTD|\$)\s*\+?\s*(\d{1,5})(?!\d)|\+?(\d{1,5})\s*元/gi
// 行尾的裸數字，前面要有分隔（空白、冒號、破折號…）：「雞腿便當 100」「貢丸湯：30」「牛小排 +110」
const TRAILING = /^(.*?)([\s:：\-—–=…·]+)\+?(\d{1,5})\s*$/
// 品名與價格黏在一起：「雞腿便當100」（品名最後一個字要是文字或右括號，價格不能 0 開頭）
const GLUED = /^(.*[\p{L}）)])([1-9]\d{1,4})$/u

const BULLET = /^\s*(?:[-*•・●▪]+|\d{1,3}[.)、]|\(\d{1,3}\))\s*/

function cleanName(s: string) {
  return s
    .replace(/^[\s:：\-—–=…·|]+/, '')
    .replace(/[\s:：\-—–=…·|]+$/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 有意義的品名：至少要有一個中英文字，不能只是數字或符號 */
const isName = (s: string) => /[\p{L}]/u.test(s)

function parseLine(raw: string): ParsedItem[] {
  let line = normalize(raw).trim()

  // Markdown 表格列：| 雞腿便當 | 100 |
  if (line.startsWith('|')) {
    line = line
      .split('|')
      .map((c) => c.trim())
      .filter(Boolean)
      .join(' ')
  }
  line = line.replace(BULLET, '')

  // 1) 有明確價格標記：可能一行多個品項
  const items: ParsedItem[] = []
  let last = 0
  for (const m of line.matchAll(MARKED)) {
    const name = cleanName(line.slice(last, m.index).replace(/\+\s*$/, ''))
    const price = Number(m[1] ?? m[2])
    if (isName(name)) items.push({ name, price })
    last = m.index + m[0].length
  }
  if (items.length) return items

  // 2) 行尾裸數字
  const t = line.match(TRAILING)
  if (t) {
    const [, rawName, sep, price] = t
    // 「11:00-14:00」這種：品名以數字結尾、且分隔沒有空白，視為時間或電話，不是價格
    if (!(/\d$/.test(rawName) && !/\s/.test(sep))) {
      const name = cleanName(rawName)
      if (isName(name)) return [{ name, price: Number(price) }]
    }
  }

  // 3) 品名與價格黏在一起
  const g = line.match(GLUED)
  if (g) {
    const name = cleanName(g[1])
    if (isName(name)) return [{ name, price: Number(g[2]) }]
  }
  return []
}

/** 把貼上的文字（Claude 回覆、手機原況文字、手打）拆成品項。 */
export function parseItems(text: string): ParseResult {
  const items: ParsedItem[] = []
  const skipped: string[] = []
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim()) continue
    const found = parseLine(raw)
    if (found.length) items.push(...found)
    else if (!/^\s*\|?[\s|:-]*$/.test(raw) && !/^\s*\|?\s*品名/.test(raw)) skipped.push(raw.trim())
  }
  return { items, skipped }
}
