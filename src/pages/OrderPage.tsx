import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api, type Menu, type Order, type PaymentMethod } from '../api'
import { money, orderTotal, paymentLabel } from '../lib'

const btn = 'rounded-lg bg-amber-600 px-4 py-2 font-medium text-white hover:bg-amber-700 disabled:opacity-50'

export default function OrderPage() {
  const { id = '' } = useParams()
  const mineKey = `my-order-${id}`
  const [menu, setMenu] = useState<Menu | null | undefined>(undefined)
  const [name, setName] = useState('')
  const [payment, setPayment] = useState<PaymentMethod>('cash')
  const [qty, setQty] = useState<Record<string, number>>({})
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [mine, setMine] = useState<Order | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void (async () => {
      setMenu(await api.getMenu(id))
      const mineId = localStorage.getItem(mineKey)
      const o = mineId ? await api.getOrder(mineId) : null
      if (o) {
        setMine(o)
        setName(o.customerName)
        setPayment(o.paymentMethod)
        setQty(Object.fromEntries(o.lines.map((l) => [l.menuItemId, l.qty])))
        setNotes(Object.fromEntries(o.lines.map((l) => [l.menuItemId, l.note])))
      }
    })()
  }, [id, mineKey])

  if (menu === undefined) return <p>載入中…</p>
  if (menu === null) return <p>找不到這份菜單，請確認連結。</p>

  const lines = menu.items
    .filter((i) => (qty[i.id] ?? 0) > 0)
    .map((i) => ({ menuItemId: i.id, qty: qty[i.id], note: notes[i.id] ?? '' }))
  const total = orderTotal(menu, { lines })
  const closed = menu.status === 'closed'

  async function submit() {
    if (!menu) return
    if (!name.trim()) return setError('請填寫訂購人姓名')
    if (lines.length === 0) return setError('請至少選一個品項')
    setBusy(true)
    setError('')
    try {
      const input = { customerName: name.trim(), paymentMethod: payment, lines }
      const o = mine ? await api.updateOrder(mine.id, input) : await api.placeOrder(menu.id, input)
      localStorage.setItem(mineKey, o.id)
      setMine(o)
    } catch (e) {
      setError(e instanceof Error ? e.message : '送出失敗')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5 pb-24">
      <h1 className="text-xl font-bold">{menu.title}</h1>
      {closed && <p className="rounded-lg bg-red-50 p-3 text-red-700">已截止點餐。</p>}
      {menu.imageUrl && <img src={menu.imageUrl} alt="菜單" className="w-full rounded-lg border" />}

      <label className="block space-y-1">
        <span className="text-sm font-medium">訂購人</span>
        <input className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2" value={name} onChange={(e) => setName(e.target.value)} placeholder="請輸入你的名字" />
      </label>

      <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
        {menu.items.map((i) => {
          const q = qty[i.id] ?? 0
          return (
            <li key={i.id} className="space-y-2 p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium">{i.name}</div>
                  <div className="text-sm text-stone-500">{money(i.price)}</div>
                </div>
                <div className="flex items-center gap-3">
                  <button className="h-9 w-9 rounded-full border text-lg disabled:opacity-30" disabled={closed || q === 0} onClick={() => setQty({ ...qty, [i.id]: q - 1 })}>
                    −
                  </button>
                  <span className="w-5 text-center">{q}</span>
                  <button className="h-9 w-9 rounded-full border text-lg disabled:opacity-30" disabled={closed} onClick={() => setQty({ ...qty, [i.id]: q + 1 })}>
                    ＋
                  </button>
                </div>
              </div>
              {q > 0 && (
                <input
                  className="w-full rounded border border-stone-300 px-2 py-1 text-sm"
                  placeholder="備註（例：不要辣、飯少）"
                  value={notes[i.id] ?? ''}
                  onChange={(e) => setNotes({ ...notes, [i.id]: e.target.value })}
                />
              )}
            </li>
          )
        })}
      </ul>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">付款方式</legend>
        {(['cash', 'bank'] as const).map((m) => (
          <label key={m} className="flex items-center gap-2">
            <input type="radio" checked={payment === m} onChange={() => setPayment(m)} />
            {paymentLabel(m)}
          </label>
        ))}
        {payment === 'bank' && (
          <p className="rounded-lg bg-stone-100 p-3 text-sm">{menu.bankInfo ? `匯款資訊：${menu.bankInfo}` : '發起人沒有填寫匯款資訊，請私下詢問。'}</p>
        )}
      </fieldset>

      {error && <p className="text-red-600">{error}</p>}
      {mine && !busy && <p className="text-green-700">✅ 已送出訂單，截止前可以再修改後重新送出。</p>}

      <div className="fixed inset-x-0 bottom-0 border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div className="text-lg font-bold">合計 {money(total)}</div>
          <button className={btn} disabled={closed || busy} onClick={submit}>
            {mine ? '更新訂單' : '送出訂單'}
          </button>
        </div>
      </div>
    </div>
  )
}
