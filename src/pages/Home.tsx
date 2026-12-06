import { useEffect, useMemo, useState } from 'react'
import { api, type ParsedItem } from '../api'

const input = 'w-full rounded-lg border border-stone-300 bg-white px-3 py-2'
const KEY_STORAGE = 'lunch-order-anthropic-key'
const btn = 'rounded-lg bg-amber-600 px-4 py-2 font-medium text-white hover:bg-amber-700 disabled:opacity-50'

export default function Home() {
  const [title, setTitle] = useState('')
  const [bankInfo, setBankInfo] = useState('')
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(KEY_STORAGE) ?? '')
  const [image, setImage] = useState<File | string | null>(null)
  const [urlText, setUrlText] = useState('')
  const [dragging, setDragging] = useState(false)
  const [failedSrc, setFailedSrc] = useState('')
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
    setItems(null)
  }

  function onUrlChange(v: string) {
    setUrlText(v)
    setItems(null)
    const t = v.trim()
    setImage(/^https?:\/\/\S+$/i.test(t) ? t : null)
  }

  // 預覽圖：檔案用 object URL，網址直接用（object URL 隨頁面關閉釋放）
  const preview = useMemo(() => (typeof image === 'string' ? image : image ? URL.createObjectURL(image) : ''), [image])
  const previewFailed = failedSrc === preview

  // 直接 Ctrl+V / ⌘+V 貼上截圖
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

  async function parse() {
    if (!image) return
    setBusy(true)
    setError('')
    try {
      setItems(await api.parseMenu(image, apiKey))
    } catch (e) {
      setError(e instanceof Error ? e.message : '辨識失敗')
    } finally {
      setBusy(false)
    }
  }

  async function publish() {
    if (!image || !items) return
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
    <div className="space-y-5">
      <h1 className="text-xl font-bold">上傳今天的菜單</h1>
      <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
        目前是「試用版」：訂單資料只存在這個瀏覽器，同事暫時看不到彼此的訂單。菜單辨識是真的，會呼叫 Claude。
      </p>

      <section className="space-y-2">
        <h2 className="font-bold">① 選擇菜單圖片</h2>
        <label
          className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-8 text-center ${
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
          </div>
        )}
      </section>

      <label className="block space-y-1">
        <span className="text-sm font-medium">菜單標題</span>
        <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例：12/8 巷口便當" />
      </label>
      <div className="space-y-1">
        <label className="block space-y-1">
          <span className="text-sm font-medium">Anthropic API 金鑰（用來辨識菜單）</span>
          <input
            className={input}
            type="password"
            autoComplete="off"
            value={apiKey}
            onChange={(e) => {
              setApiKey(e.target.value)
              localStorage.setItem(KEY_STORAGE, e.target.value.trim())
            }}
            placeholder="sk-ant-..."
          />
        </label>
        <p className="text-xs text-stone-500">
          金鑰只存在你這個瀏覽器，不會放在網站或程式碼裡；辨識費用算在你的帳號。同事點餐不需要金鑰。
          {' '}
          <a className="underline" href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer">
            到哪裡取得金鑰
          </a>
          {apiKey && (
            <>
              {' ｜ '}
              <button
                type="button"
                className="underline"
                onClick={() => {
                  setApiKey('')
                  localStorage.removeItem(KEY_STORAGE)
                }}
              >
                清除金鑰
              </button>
            </>
          )}
        </p>
      </div>
      <label className="block space-y-1">
        <span className="text-sm font-medium">銀行轉帳資訊（選填）</span>
        <input className={input} value={bankInfo} onChange={(e) => setBankInfo(e.target.value)} placeholder="例：000 銀行 1234-5678-9012" />
      </label>
      {!items && (
        <button className={btn} disabled={!image || busy} onClick={parse}>
          {busy ? '辨識中…（約 10～30 秒）' : '辨識菜單'}
        </button>
      )}

      {items && (
        <section className="space-y-3">
          <h2 className="font-bold">請檢查辨識結果（可修改、刪除、新增）</h2>
          {items.map((it, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                className={input}
                value={it.name}
                onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))}
              />
              <input
                className={`${input} w-28`}
                type="number"
                min={0}
                value={it.price}
                onChange={(e) => setItems(items.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) } : x)))}
              />
              <button className="px-2 text-red-600" onClick={() => setItems(items.filter((_, i) => i !== idx))} aria-label="刪除">
                ✕
              </button>
            </div>
          ))}
          <div className="flex gap-3">
            <button className="rounded-lg border border-stone-300 px-4 py-2" onClick={() => setItems([...items, { name: '', price: 0 }])}>
              ＋ 新增品項
            </button>
            <button className={btn} disabled={busy} onClick={publish}>
              {busy ? '發布中…' : '確認並發布'}
            </button>
          </div>
        </section>
      )}

      {error && <p className="text-red-600">{error}</p>}
      {error && !items && image && (
        <button className="text-sm underline" onClick={() => setItems([{ name: '', price: 0 }])}>
          改用手動輸入品項
        </button>
      )}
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
