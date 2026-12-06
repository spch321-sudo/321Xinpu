/* 新埔家 — 教會自己填寫的設定。留空的欄位，畫面上會自動顯示「請洽教會」，不會出現空白或假資料。 */
var XP_CONFIG = {
  appName: '新埔家',
  feedUrl: 'content.json',                /* 內容檔：直接改 content.json 就能更新消息、時間、講道，不用升版 */
  apiUrl: '',                             /* 後端網址（Cloudflare Worker）。部署好貼在這裡，代禱牆與同工台就會開通 */
  church: '貴格會新埔教會',
  theme: '回到起初',
  themeSub: '被造的起初　得救的起初',
  themeVerse: '創世記 1:1　啟示錄 2:5',
  times: { saturday: '', sunday: '' },   /* 例：'晚上 7:30' */
  address: '',                            /* 教會地址 */
  mapUrl: '',                             /* Google 地圖連結，一鍵導航用 */
  phone: '',
  liveUrl: '',                            /* 線上直播連結 */
  offering: '',                           /* 奉獻方式說明（文字） */
  news: [
    { title: '歡迎使用新埔家', body: '把這個 App 加到手機主畫面，之後一點就開。' }
  ],
  sermons: [
    /* { title:'講題', date:'2027-01-03', speaker:'講員', verse:'經文', textUrl:'', slidesUrl:'', audioUrl:'' } */
  ]
};
