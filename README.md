# 午餐訂購

同事一起訂午餐的小網站：上傳菜單圖片 → 辨識品項與價格 → 訂購人填名字、選品項、自動算錢 → 付款選銀行或現金。

## 目前狀態：試用版
- 訂單資料只存在各人瀏覽器的 localStorage，同事之間不會共用（之後接 Supabase）。
- 菜單辨識在瀏覽器直接呼叫 Claude（`claude-sonnet-5-5`，`src/ai/recognize.ts`）。
- 發起人在首頁貼上自己的 Anthropic API 金鑰，金鑰只存在自己的瀏覽器，不在程式碼或 repo 裡；同事點餐不需要金鑰。

## 開發
```bash
npm install
npm run dev     # 開發伺服器
npm run build   # 型別檢查 + 建置到 dist/
npm run lint
```

資料存取集中在 `src/api/`（介面 `types.ts`，目前實作 `mock.ts`），接 Supabase 時只需新增實作並在 `src/api/index.ts` 切換。

## 部署
網站放在 GitHub Pages（`gh-pages` 分支，內容為 `dist/`）。使用相對路徑與 `#` 路由，可放在任何子路徑下。
