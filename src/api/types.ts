export type PaymentMethod = 'bank' | 'cash'

export interface MenuItem {
  id: string
  name: string
  price: number
}

export interface Menu {
  id: string
  title: string
  imageUrl: string
  bankInfo: string
  status: 'open' | 'closed'
  createdAt: string
  items: MenuItem[]
}

export interface OrderLine {
  menuItemId: string
  qty: number
  note: string
}

export interface Order {
  id: string
  menuId: string
  customerName: string
  paymentMethod: PaymentMethod
  paid: boolean
  createdAt: string
  lines: OrderLine[]
}

export interface ParsedItem {
  name: string
  price: number
}

export interface NewMenuInput {
  title: string
  /** 上傳的檔案，或圖片網址 */
  image: File | string
  bankInfo: string
  items: ParsedItem[]
}

export interface OrderInput {
  customerName: string
  paymentMethod: PaymentMethod
  lines: OrderLine[]
}

/** 資料存取介面：目前由 mock.ts 實作，之後換成 Supabase 實作即可。 */
export interface LunchApi {
  /** 辨識菜單圖片。正式版由 Supabase Edge Function 呼叫 Claude。 */
  parseMenu(image: File | string, passphrase: string): Promise<ParsedItem[]>
  createMenu(input: NewMenuInput): Promise<{ menu: Menu; adminToken: string }>
  getMenu(id: string): Promise<Menu | null>
  listOrders(menuId: string): Promise<Order[]>
  placeOrder(menuId: string, input: OrderInput): Promise<Order>
  updateOrder(orderId: string, input: OrderInput): Promise<Order>
  getOrder(orderId: string): Promise<Order | null>
  verifyAdmin(menuId: string, token: string): Promise<boolean>
  setPaid(menuId: string, token: string, orderId: string, paid: boolean): Promise<void>
  setStatus(menuId: string, token: string, status: 'open' | 'closed'): Promise<void>
}
