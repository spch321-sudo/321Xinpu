# 新埔家（321Xinpu）

貴格會新埔教會專屬 App（PWA）。第一版為純前端靜態網站，部署在 GitHub Pages。

## 內容
- 今天：最新消息、今日經文與朗讀、下一次聚會、第一次來教會
- 聚會：本週、講道庫、2027 行事曆（可下載 .ics）
- 小家：小家長工作台（點名、問候提示、每週兩題、一鍵回報，資料只存在手機）
- 旅程：認識／生命／關係／事工／繁殖，本人自己標記，只存在手機
- 更多：認識新埔、第一次來教會、奉獻、延伸 App、設定（字級）

## 教會要填的資料
改 `content.json` 即可，**不用改程式、不用升版**，開著 App 的人下次打開就會看到。
留空的欄位，畫面會顯示「請洽教會」，不會出現假資料。
- `times`（週六、主日）、`address`、`mapUrl`、`phone`、`liveUrl`、`offering`
- `news`、`sermons`

`js/config.js` 只放預設值與 `feedUrl`。

## 自動更新（同 321 App 規格）
- `version.json` 輪詢、Service Worker 版本化快取、網路優先、有新版自動套用；忙碌中只顯示更新列。
- 設定頁可看版本、檢查更新、強制更新（只清 `xinpu-` 開頭的快取）。
- **每次改程式後、上傳前執行 `python3 bump.py`**（同步 index.html、sw.js、version.json 三處版本）。只改 content.json 不用。

## 備份與還原
設定頁可匯出／匯入 JSON（小家長資料與旅程只存在手機）。

## 技術規範
ES5（不用箭頭函式、const/let、樣板字串）。更新後執行 `node --check js/*.js sw.js`。
不使用外部字型（離線與大陸可用）。

## 隱私
資料只存在本機；不顯示同工姓名；聖餐日期依規則推算，以教會公告為準。

## 代禱牆與同工台（需要部署一個 Worker）
後端程式：`worker/xinpu-api.js`（Cloudflare Worker + D1）。部署前 App 會顯示「還在預備中」。
1. Cloudflare → D1 → Create database，名稱 `xinpu`。
2. Workers & Pages → Create Worker，名稱 `xinpu-api` → Deploy → Edit code，貼上 `worker/xinpu-api.js` 全部內容 → Deploy。
3. Settings → Bindings → Add → D1 database，變數名 `DB`，選 `xinpu`。
4. Settings → Variables and Secrets → Add → 類型 Secret，名稱 `STAFF_KEY`，值＝同工密碼（自己訂，告訴同工）→ Deploy。
5. 打開 `https://xinpu-api.（你的帳號）.workers.dev`，看到 `"service":"xinpu-api"` 且 `"staffKey":true` 就完成。
6. 把網址貼到 `js/config.js` 的 `apiUrl`，執行 `python3 bump.py`，上傳。

代禱：可選「只給牧者與同工看」；每人每天最多 5 則；保留 120 天。同工公告：只有輸入同工密碼才看得到。

## 之後要做
小家聊天室、受洗報名、授權碼與角色分級。
