import { useEffect, useMemo, useState } from 'react'
import { api, type ParsedItem } from '../api'
import { CLAUDE_PROMPT } from '../claudePrompt'
import { parseItems } from '../parseItems'

const input = 'w-full rounded-lg border border-stone-300 bg-white px-3 py-2'
const btn = 'rounded-lg bg-amber-600 px-4 py-2 font-medium text-white hover:bg-amber-700 disabled:opacity-50'
const btnGhost = 'rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm hover:border-amber-500'

export default function Home() {
  const [title, setTitle] = useState('')
  const [bankInfo, setBankInfo] = useState('')
  const [image, setImage] = useState<File | string | null>(null)
  const [urlText, setUrlText] = useState('')
  const [dragging, setDragging] = useState(false)
  const [failedSrc, setFailedSrc] = useState('')
  const [listText, setListText] = useState('')
  const [skipped, setSkipped] = useState<string[]>([])
  const [copied, setCopied] = useState(false)
  const [items, setItems] = useState<ParsedItem[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [links, setLinks] = useState<{ order: string; admin: string } | null>(null)

  const base = `${location.origin}${location.pathname}#`

  function pickFile(file: File | null | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/')) return setError('請選擇圖片檔（jpg、png 等）')
    setError('')
    setImage(file)
    setUrlText('')
  }

  function onUrlChange(v: string) {
    setUrlText(v)
    const t = v.trim()
    setImage(/^https?:\/\/\S+$/i.test(t) ? t : null)
  }

  // 預覽圖：檔案用 object URL，網址直接用（object URL 隨頁面關閉釋放）
  const preview = useMemo(() => (typeof image === 'string' ? image : image ? URL.createObjectURL(image) : ''), [image])
  const previewFailed = failedSrc === preview

  // 直接 Ctrl+V / ⌘+V 貼上截圖（貼上文字不受影響）
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = Array.from(e.clipboardData?.files ?? []).find((x) => x.type.startsWith('image/'))
      if (f) {
        e.preventDefault()
        pickFile(f)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(CLAUDE_PROMPT)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('無法自動複製，請手動選取下方提示詞複製。')
    }
  }

  function organize() {
    const r = parseItems(listText)
    setSkipped(r.skipped)
    if (r.items.length === 0) {
      setItems(null)
      return setError('沒有找到「品名 價格」格式的內容。請確認每行都有品名和價格，例如「雞腿便當 100」。')
    }
    setError('')
    setItems(r.items)
  }

  async function publish() {
    if (!items) return
    const clean = items.filter((i) => i.name.trim() && i.price >= 0)
    if (!title.trim()) return setError('請填菜單標題')
    if (clean.length === 0) return setError('至少要有一個品項')
    setBusy(true)
    setError('')
    try {
      const { menu, adminToken } = await api.createMenu({ title: title.trim(), image, bankInfo, items: clean })
      setLinks({
        order: `${base}/m/${menu.id}`,
        admin: `${base}/m/${menu.id}/admin?token=${adminToken}`,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : '發布失敗')
    } finally {
      setBusy(false)
    }
  }

  if (links) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">菜單已發布 ✅</h1>
        <LinkBox label="點餐連結（貼到群組給大家）" url={links.order} />
        <LinkBox label="管理連結（只有你自己留著，可關閉點餐、標記已付）" url={links.admin} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">建立今天的菜單</h1>
      <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
        目前是「試用版」：訂單資料只存在這個瀏覽器，同事暫時看不到彼此的訂單。
      </p>

      <section className="space-y-2">
        <h2 className="font-bold">① 菜單圖片（選填，同事點餐時看得到）</h2>
        <label
          className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center ${
            dragging ? 'border-amber-600 bg-amber-50' : 'border-stone-300 bg-white hover:border-amber-500'
          }`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            pickFile(e.dataTransfer.files[0])
          }}
        >
          <span className="text-3xl">📷</span>
          <span className="font-medium">點這裡選擇圖片，或把圖片拖進來</span>
          <span className="text-sm text-stone-500">也可以直接按 Ctrl+V（Mac：⌘+V）貼上截圖</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-stone-600">或貼上圖片網址</span>
          <input
            className={input}
            type="url"
            inputMode="url"
            value={urlText}
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder="https://example.com/menu.jpg"
          />
        </label>
        {urlText.trim() && typeof image !== 'string' && <p className="text-sm text-red-600">網址要以 http:// 或 https:// 開頭。</p>}
        {preview && (
          <div className="space-y-1">
            <img src={preview} alt="菜單預覽" className="max-h-80 rounded-lg border" onError={() => setFailedSrc(preview)} />
            {previewFailed && <p className="text-sm text-red-600">這個圖片網址無法顯示，請確認網址是圖片本身的連結。</p>}
            <button className="text-sm text-stone-500 underline" onClick={() => onUrlChange('')}>
              移除圖片
            </button>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-bold">② 貼上品項清單</h2>
        <div className="space-y-2 rounded-lg border border-stone-200 bg-white p-3 text-sm">
          <p className="font-medium">怎麼取得品項清單？選一種：</p>
          <div className="space-y-1">
            <p>
              <span className="font-medium">用 Claude：</span>
              按「複製提示詞」→ 到 claude.ai 上傳菜單圖片、貼上提示詞送出 → 把 Claude 的回覆整段複製，貼到下面。
            </p>
            <div className="flex flex-wrap gap-2">
              <button className={btnGhost} onClick={copyPrompt}>
                {copied ? '✅ 已複製提示詞' : '📋 複製提示詞'}
              </button>
              <a className={btnGhost} href="https://claude.ai/new" target="_blank" rel="noreferrer">
                開啟 claude.ai ↗
              </a>
            </div>
            <details className="text-stone-500">
              <summary className="cursor-pointer">查看提示詞內容</summary>
              <pre className="mt-1 whitespace-pre-wrap rounded bg-stone-50 p-2 text-xs">{CLAUDE_PROMPT}</pre>
            </details>
          </div>
          <p>
            <span className="font-medium">用手機：</span>
            iPhone 在照片上長按文字（原況文字），或用 Google Lens 選取文字 → 複製，貼到下面。
          </p>
          <p>
            <span className="font-medium">自己打：</span>
            一行一個，例如「雞腿便當 100」。
          </p>
        </div>
        <textarea
          className={`${input} min-h-40 font-mono text-sm`}
          value={listText}
          onChange={(e) => setListText(e.target.value)}
          placeholder={'雞腿便當 100\n排骨便當 $90\n加量：滷蛋 $15'}
          aria-label="品項清單"
        />
        <div className="flex flex-wrap items-center gap-3">
          <button className={btn} disabled={!listText.trim()} onClick={organize}>
            {items ? '重新整理品項' : '整理成品項'}
          </button>
          {!items && (
            <button className="text-sm underline" onClick={() => setItems([{ name: '', price: 0 }])}>
              或直接一筆一筆新增
            </button>
          )}
        </div>
      </section>

      {items && (
        <section className="space-y-3">
          <h2 className="font-bold">③ 檢查品項（共 {items.length} 個，可修改、刪除、新增）</h2>
          {skipped.length > 0 && (
            <details className="rounded-lg bg-stone-100 p-2 text-sm text-stone-600">
              <summary className="cursor-pointer">有 {skipped.length} 行找不到價格，已略過（點開查看）</summary>
              <ul className="mt-1 list-disc pl-5">
                {skipped.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </details>
          )}
          {items.map((it, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                className={input}
                value={it.name}
                aria-label="品名"
                onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))}
              />
              <input
                className={`${input} w-28`}
                type="number"
                min={0}
                value={it.price}
                aria-label="價格"
                onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) } : x)))}
              />
              <button className="px-2 text-red-600" onClick={() => setItems(items.filter((_, i) => i !== idx))} aria-label="刪除">
                ✕
              </button>
            </div>
          ))}
          <button className={btnGhost} onClick={() => setItems([...items, { name: '', price: 0 }])}>
            ＋ 新增品項
          </button>
        </section>
      )}

      {items && (
        <section className="space-y-3">
          <h2 className="font-bold">④ 發布</h2>
          <label className="block space-y-1">
            <span className="text-sm font-medium">菜單標題</span>
            <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例：12/8 巷口便當" />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium">銀行轉帳資訊（選填）</span>
            <input className={input} value={bankInfo} onChange={(e) => setBankInfo(e.target.value)} placeholder="例：000 銀行 1234-5678-9012" />
          </label>
          <button className={btn} disabled={busy} onClick={publish}>
            {busy ? '發布中…' : '確認並發布'}
          </button>
        </section>
      )}

      {error && <p className="text-red-600">{error}</p>}
    </div>
  )
}

function LinkBox({ label, url }: { label: string; url: string }) {
  return (
    <div className="space-y-1 rounded-lg border border-stone-200 bg-white p-3">
      <div className="text-sm font-medium">{label}</div>
      <div className="flex gap-2">
        <input readOnly className="w-full rounded border border-stone-300 px-2 py-1 text-sm" value={url} onFocus={(e) => e.target.select()} />
        <button className="rounded border border-stone-300 px-3 text-sm" onClick={() => navigator.clipboard.writeText(url)}>
          複製
        </button>
      </div>
    </div>
  )
}
