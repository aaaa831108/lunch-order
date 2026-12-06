import { HashRouter, Link, Route, Routes } from 'react-router-dom'
import Admin from './pages/Admin'
import Home from './pages/Home'
import OrderPage from './pages/OrderPage'

export default function App() {
  return (
    <HashRouter>
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center px-4 py-3">
          <Link to="/" className="text-lg font-bold">🍱 午餐訂購</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/m/:id" element={<OrderPage />} />
          <Route path="/m/:id/admin" element={<Admin />} />
          <Route path="*" element={<p>找不到頁面。</p>} />
        </Routes>
      </main>
    </HashRouter>
  )
}
