import Anthropic from '@anthropic-ai/sdk'
import type { ParsedItem } from '../api/types'

const MODEL = 'claude-sonnet-5-5'

const SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          price: { type: 'integer' },
        },
        required: ['name', 'price'],
        additionalProperties: false,
      },
    },
  },
  required: ['items'],
  additionalProperties: false,
} as const

const PROMPT = `你是餐廳菜單判讀助手。這是一張菜單圖片，請整理出「顧客可以點的品項」與價格。

規則：
1. 只列可以下單的品項，價格為新台幣整數。不要列：電話、地址、營業時間、熱量表、營養資訊、QR code、廣告標語、說明文字。
2. 品名使用菜單上的中文原文，不要翻譯，不要加英文副標。品名旁的小字備註可保留在括號內，例如「白灼中卷（限量）」。
3. 若同一個品名出現在菜單的不同區塊且價格不同（例如單點與套餐），在品名前加上區塊名稱，格式為「區塊｜品名」，例如「單點｜骰子牛」，讓每個品項名稱都不重複。價格相同或名稱不重複的品項，不需要加區塊前綴。
4. 「加量」「加購」「加價」這類附加項目，品名寫成「加量：牛小排」的形式（冒號前用菜單上的區塊名稱），price 填加價金額（正整數，不含加號）。
5. 價格看不清楚或沒有標價的品項，不要猜，直接略過。
6. 依菜單由上到下、由左到右的順序輸出。`

/** 縮圖後轉 base64 JPEG，避免圖片過大（Claude 單張上限 5MB，且過大的圖會被縮小）。 */
async function fileToBase64Jpeg(file: File, maxSide = 2000): Promise<string> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.85).split(',')[1]
}

/**
 * 直接在瀏覽器呼叫 Claude 辨識菜單。
 * API 金鑰由使用者貼上、只存在他自己的瀏覽器，不會寫進程式碼或 repo。
 */
export async function recognizeMenu(image: File | string, apiKey: string): Promise<ParsedItem[]> {
  const key = apiKey.trim()
  if (!key) throw new Error('請先填入 Anthropic API 金鑰')

  const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true })
  const imageBlock: Anthropic.ImageBlockParam =
    typeof image === 'string'
      ? { type: 'image', source: { type: 'url', url: image } }
      : { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: await fileToBase64Jpeg(image) } }

  let res: Anthropic.Message
  try {
    res = await client.messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: [imageBlock, { type: 'text', text: PROMPT }] }],
    })
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new Error('API 金鑰無效，請確認是否貼對、是否已停用。')
    if (e instanceof Anthropic.PermissionDeniedError) throw new Error('這把 API 金鑰沒有權限使用此功能。')
    if (e instanceof Anthropic.RateLimitError) throw new Error('呼叫太頻繁或額度已用完，請稍後再試。')
    if (e instanceof Anthropic.BadRequestError)
      throw new Error(
        typeof image === 'string'
          ? '辨識失敗：Claude 讀不到這個圖片網址，請改用上傳檔案或貼上截圖。'
          : `辨識失敗：${e.message}`,
      )
    if (e instanceof Anthropic.APIConnectionError) throw new Error('連不上 Claude，請檢查網路連線。')
    if (e instanceof Anthropic.APIError) throw new Error(`辨識失敗（${e.status ?? '未知錯誤'}）：${e.message}`)
    throw e
  }

  if (res.stop_reason === 'refusal') throw new Error('Claude 拒絕處理這張圖片，請換一張或改用手動輸入。')
  if (res.stop_reason === 'max_tokens') throw new Error('菜單太長，回應被截斷，請裁成幾張分開辨識。')

  const text = res.content.find((b) => b.type === 'text')
  let raw: unknown
  try {
    raw = JSON.parse(text && text.type === 'text' ? text.text : '')
  } catch {
    throw new Error('辨識結果格式不正確，請再試一次。')
  }

  const list = (raw as { items?: { name?: unknown; price?: unknown }[] }).items ?? []
  const items = list
    .filter((i) => typeof i.name === 'string' && i.name.trim() && Number.isInteger(i.price) && (i.price as number) >= 0)
    .map((i) => ({ name: (i.name as string).trim(), price: i.price as number }))
  if (items.length === 0) throw new Error('沒有辨識到任何品項，請換一張更清晰的圖片，或改用手動輸入。')
  return items
}
