import type { LunchApi, Menu, Order, OrderInput } from './types'

// 本機假資料實作：資料只存在這個瀏覽器的 localStorage。
const KEY = 'lunch-order-mock-v1'

interface Db {
  menus: (Menu & { adminToken: string })[]
  orders: Order[]
}

const load = (): Db => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '') as Db
  } catch {
    return { menus: [], orders: [] }
  }
}
const save = (db: Db) => localStorage.setItem(KEY, JSON.stringify(db))
const uid = () => crypto.randomUUID()
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** 縮圖後轉 data URL，避免塞爆 localStorage。 */
async function toDataUrl(file: File, maxSide = 1400): Promise<string> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.7)
}

const stripToken = ({ adminToken: _t, ...menu }: Menu & { adminToken: string }): Menu => menu

export const mockApi: LunchApi = {
  async parseMenu() {
    // 假辨識：回傳固定範例，只用來走通流程。正式版會真的讀圖。
    await wait(1200)
    return [
      { name: '雞腿便當', price: 100 },
      { name: '排骨便當', price: 90 },
      { name: '控肉飯', price: 70 },
      { name: '陽春麵', price: 50 },
      { name: '貢丸湯', price: 30 },
    ]
  },

  async createMenu({ title, image, bankInfo, items }) {
    const db = load()
    const adminToken = uid()
    const menu = {
      id: uid(),
      title,
      imageUrl: typeof image === 'string' ? image : await toDataUrl(image),
      bankInfo,
      status: 'open' as const,
      createdAt: new Date().toISOString(),
      items: items.map((i) => ({ id: uid(), ...i })),
      adminToken,
    }
    db.menus.push(menu)
    save(db)
    return { menu: stripToken(menu), adminToken }
  },

  async getMenu(id) {
    const m = load().menus.find((x) => x.id === id)
    return m ? stripToken(m) : null
  },

  async listOrders(menuId) {
    return load().orders.filter((o) => o.menuId === menuId)
  },

  async placeOrder(menuId, input: OrderInput) {
    const db = load()
    const menu = db.menus.find((m) => m.id === menuId)
    if (!menu) throw new Error('找不到這份菜單')
    if (menu.status !== 'open') throw new Error('這份菜單已經截止點餐')
    const order: Order = {
      id: uid(),
      menuId,
      paid: false,
      createdAt: new Date().toISOString(),
      ...input,
    }
    db.orders.push(order)
    save(db)
    return order
  },

  async updateOrder(orderId, input) {
    const db = load()
    const order = db.orders.find((o) => o.id === orderId)
    if (!order) throw new Error('找不到這筆訂單')
    const menu = db.menus.find((m) => m.id === order.menuId)
    if (menu?.status !== 'open') throw new Error('這份菜單已經截止點餐')
    Object.assign(order, input)
    save(db)
    return order
  },

  async getOrder(orderId) {
    return load().orders.find((o) => o.id === orderId) ?? null
  },

  async verifyAdmin(menuId, token) {
    return load().menus.some((m) => m.id === menuId && m.adminToken === token)
  },

  async setPaid(menuId, token, orderId, paid) {
    const db = load()
    if (!db.menus.some((m) => m.id === menuId && m.adminToken === token)) throw new Error('沒有權限')
    const order = db.orders.find((o) => o.id === orderId && o.menuId === menuId)
    if (order) order.paid = paid
    save(db)
  },

  async setStatus(menuId, token, status) {
    const db = load()
    const menu = db.menus.find((m) => m.id === menuId && m.adminToken === token)
    if (!menu) throw new Error('沒有權限')
    menu.status = status
    save(db)
  },
}
