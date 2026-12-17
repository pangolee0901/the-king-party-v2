# 夜局 AI 司儀廳（NightRoom AI）🎙️🍻

全自動由系統擔任主持人（AI System Host）嘅香港廣東話多機互動派對遊戲網站！

- **大電視 / 電腦（TV Auto-MC）**：擔任全自動司儀，負責產生房號與 QR Code、自動平衡分隊、廣東話語音廣播（Web Speech `zh-HK`）＋ 動畫字幕、音效倒數、私密派角與自動結算積分／飲酒數。
- **玩家手機（Mobile Controller & Co-Governance）**：掃描大電視 QR Code 即刻入房，支援投票揀 Game、長按偷睇秘密角色或隱藏賽馬規則、搶答／盲數／發彈幕、全場過半共治議案，以及**單挑雙方手機互認勝負（意見不合自動觸發 15 秒全場公審）**。

---

## 精選 14 款全自動系統主持遊戲

1. **熱鬧酒 Game**：傾計禁語地雷、國王杯 King's Cup、隨機定時炸彈（3 秒快答）、Never Have I Ever 真心話酒局、搭巴士 Ride the Bus 地獄四關
2. **全場互動搶答**：港版 Heads Up! 放頭頂估人物、極速估歌／搶答大戰、盲數 10.00 秒心戰大賽
3. **魔鬼的計謀（私密派角心戰）**：病毒恐怖分子（暗黑臥底）、額頭秘密數字（印度啤牌）、魔鬼暗標拍賣行（撞價抵銷）、秘密規則賽馬
4. **單挑與懲罰**：單挑擂台 × 全場押注（飛鏢／桌球／翻紙杯／街機／大話骰／十五二十／比大細）、酒局懲罰大輪盤

---

## 本地開發與測試（免設定本機即時多開模式）

未設定 Supabase 環境變數時，系統會自動啟用 `Local BroadcastChannel` 即時同步模式——同一個瀏覽器開「大電視分頁」加幾個「模擬手機分頁」即可完整試玩所有多人同步與私密派角功能！

```bash
npm install
npm run dev
```

驗證型別與正式打包：

```bash
npx tsc --noEmit
npm run build
```

---

## 雲端部署教學：Vercel ＋ Supabase 跨機實時同步

### 1. 建立 Supabase 資料庫與 Realtime
1. 到 [Supabase](https://supabase.com/) 建立免費專案。
2. 打開 **SQL Editor**，貼上並執行本倉庫的 [`supabase/schema.sql`](./supabase/schema.sql)。
3. 在 **Project Settings → API** 複製 `Project URL` 與 `anon public` key。

### 2. 部署到 Vercel（自動連接 GitHub 跨機修改）
1. 到 [Vercel](https://vercel.com/new) 匯入 GitHub 倉庫 `pangolee0901/the-king-party-v2`。
2. Framework Preset 選 **Vite**（Build Command: `npm run build`、Output Directory: `dist`）。
3. 在 **Environment Variables** 加入：
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. 點擊 **Deploy** 完成！之後無論用邊部電腦修改此 GitHub Repo 並 Push 去 `main`，Vercel 都會自動重新部署最新網站。
