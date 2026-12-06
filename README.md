# 午餐訂購

同事一起訂午餐的小網站：上傳菜單圖片 → 辨識品項與價格 → 訂購人填名字、選品項、自動算錢 → 付款選銀行或現金。

## 目前狀態：試用版
- 訂單資料只存在各人瀏覽器的 localStorage，同事之間不會共用（之後接 Supabase）。
- 不串任何 AI API。發起人自己辨識菜單（claude.ai、手機原況文字或手打），把「品名 價格」清單貼進網站，
  由 `src/parseItems.ts` 拆成品項；給 claude.ai 用的提示詞在 `src/claudePrompt.ts`。

## 開發
```bash
npm install
npm run dev     # 開發伺服器
npm run build   # 型別檢查 + 建置到 dist/
npm run lint
npm test        # 品項清單解析的單元測試
```

資料存取集中在 `src/api/`（介面 `types.ts`，目前實作 `mock.ts`），接 Supabase 時只需新增實作並在 `src/api/index.ts` 切換。

## 部署
網站放在 GitHub Pages（`gh-pages` 分支，內容為 `dist/`）。使用相對路徑與 `#` 路由，可放在任何子路徑下。
