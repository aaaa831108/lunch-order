import { useState } from 'react'
import { api, type ParsedItem } from '../api'

const input = 'w-full rounded-lg border border-stone-300 bg-white px-3 py-2'
const btn = 'rounded-lg bg-amber-600 px-4 py-2 font-medium text-white hover:bg-amber-700 disabled:opacity-50'

export default function Home() {
  const [title, setTitle] = useState('')
  const [bankInfo, setBankInfo] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const [items, setItems] = useState<ParsedItem[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [links, setLinks] = useState<{ order: string; admin: string } | null>(null)

  const base = `${location.origin}${location.pathname}#`

  async function parse() {
    if (!image) return
    setBusy(true)
    setError('')
    try {
      setItems(await api.parseMenu(image, passphrase))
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
        目前是「試用版」：資料只存在這個瀏覽器，菜單辨識也是固定的範例品項，用來確認流程。
      </p>

      <label className="block space-y-1">
        <span className="text-sm font-medium">菜單標題</span>
        <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例：12/8 巷口便當" />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">團隊通關密語（正式版用來防止他人濫用辨識）</span>
        <input className={input} value={passphrase} onChange={(e) => setPassphrase(e.target.value)} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">銀行轉帳資訊（選填）</span>
        <input className={input} value={bankInfo} onChange={(e) => setBankInfo(e.target.value)} placeholder="例：000 銀行 1234-5678-9012" />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">菜單圖片</span>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            setImage(e.target.files?.[0] ?? null)
            setItems(null)
          }}
        />
      </label>

      {image && <img src={URL.createObjectURL(image)} alt="菜單預覽" className="max-h-80 rounded-lg border" />}

      {!items && (
        <button className={btn} disabled={!image || busy} onClick={parse}>
          {busy ? '辨識中…' : '辨識菜單'}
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
