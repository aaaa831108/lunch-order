import type { Menu, Order } from './api'

export const money = (n: number) => `NT$ ${n.toLocaleString('zh-TW')}`

export const orderTotal = (menu: Menu, order: Pick<Order, 'lines'>) =>
  order.lines.reduce((sum, l) => {
    const item = menu.items.find((i) => i.id === l.menuItemId)
    return sum + (item ? item.price * l.qty : 0)
  }, 0)

export const paymentLabel = (m: 'bank' | 'cash') => (m === 'bank' ? '銀行轉帳' : '現金')
