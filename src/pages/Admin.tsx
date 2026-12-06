import { useCallback, useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { api, type Menu, type Order } from '../api'
import { money, orderTotal, paymentLabel } from '../lib'

export default function Admin() {
  const { id = '' } = useParams()
  const token = useSearchParams()[0].get('token') ?? ''
  const [menu, setMenu] = useState<Menu | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [ok, setOk] = useState<boolean | undefined>(undefined)

  const refresh = useCallback(async () => {
    setMenu(await api.getMenu(id))
    setOrders(await api.listOrders(id))
  }, [id])

  useEffect(() => {
    void (async () => {
      setOk(await api.verifyAdmin(id, token))
      await refresh()
    })()
  }, [id, token, refresh])

  if (ok === undefined) return <p>載入中…</p>
  if (!ok || !menu) return <p>管理連結無效，請使用發布時取得的管理連結。</p>

  const totals = menu.items
    .map((i) => ({ item: i, qty: orders.reduce((s, o) => s + (o.lines.find((l) => l.menuItemId === i.id)?.qty ?? 0), 0) }))
    .filter((t) => t.qty > 0)
  const grand = orders.reduce((s, o) => s + orderTotal(menu, o), 0)
  const unpaid = orders.filter((o) => !o.paid).reduce((s, o) => s + orderTotal(menu, o), 0)

  const summaryText = [
    `【${menu.title}】`,
    ...totals.map((t) => `${t.item.name} x ${t.qty}`),
    `合計 ${money(grand)}`,
  ].join('\n')

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{menu.title}（管理）</h1>
        <button
          className="rounded-lg border border-stone-300 px-3 py-1"
          onClick={async () => {
            await api.setStatus(id, token, menu.status === 'open' ? 'closed' : 'open')
            await refresh()
          }}
        >
          {menu.status === 'open' ? '關閉點餐' : '重新開放'}
        </button>
      </div>
      <p className="text-sm text-stone-600">
        狀態：{menu.status === 'open' ? '點餐中' : '已截止'}　共 {orders.length} 人　總額 {money(grand)}　尚未收 {money(unpaid)}
      </p>
      <button className="text-sm text-amber-700 underline" onClick={refresh}>重新整理</button>

      <section className="space-y-2">
        <h2 className="font-bold">品項加總（給店家）</h2>
        {totals.length === 0 ? <p className="text-stone-500">還沒有人點餐。</p> : (
          <>
            <ul className="rounded-lg border border-stone-200 bg-white">
              {totals.map((t) => (
                <li key={t.item.id} className="flex justify-between border-b border-stone-100 px-3 py-2 last:border-0">
                  <span>{t.item.name}</span><span>× {t.qty}</span>
                </li>
              ))}
            </ul>
            <button className="rounded border border-stone-300 px-3 py-1 text-sm" onClick={() => navigator.clipboard.writeText(summaryText)}>
              複製文字（貼回群組）
            </button>
          </>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="font-bold">訂購人明細（每個人要付多少）</h2>
        <ul className="space-y-2">
          {orders.map((o) => (
            <li key={o.id} className="rounded-lg border border-stone-200 bg-white p-3">
              <div className="flex items-center justify-between">
                <div className="font-medium">訂購人：{o.customerName}　{money(orderTotal(menu, o))}</div>
                <label className="flex items-center gap-1 text-sm">
                  <input
                    type="checkbox"
                    checked={o.paid}
                    onChange={async (e) => {
                      await api.setPaid(id, token, o.id, e.target.checked)
                      await refresh()
                    }}
                  />
                  已付
                </label>
              </div>
              <div className="text-sm text-stone-600">
                {paymentLabel(o.paymentMethod)}｜
                {o.lines.map((l) => {
                  const it = menu.items.find((i) => i.id === l.menuItemId)
                  return `${it?.name} ×${l.qty}${l.note ? `（${l.note}）` : ''}`
                }).join('、')}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
