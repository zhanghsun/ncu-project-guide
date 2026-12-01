# 中大開工指南｜我與 Codex 的協作歷程

本紀錄整理我如何透過對話提出需求、看過改版後調整範圍，以及哪些成果最後進入 `main`。對照基準為 **2026 年 12 月 1 日的 `main`**。對話內容以摘要呈現，合併情況依 Git 紀錄核對。 [主線版本 `b62f421`](https://github.com/zhanghsun/ncu-project-guide/tree/b62f421f5d641b39a368fe8618d9780b53ba860c)

## 1. 從構想到實作之前，多一步確認方向

我先請 Codex 閱讀專案並切換到 `UI_design`。當時網站已經有首頁、資源選題、工作台、布告欄和個人檔案。我想在輸入構想後先問清楚「要做什麼」，因此提出「構想輸入 → 專案方向探索 → 確認需求 → 實作路徑」。第一階段主要是拍競賽展示影片，需求推導使用本機資料與規則。

第一輪試作做了方向比較、專案輪廓和依需求產生的工作台。我試用後縮小範圍，提出「先找到方向，再開工」這一段值得留下，確認後接回原本的工作台。這個決定後來成為從 `main` 獨立開分支的依據。

## 2. 用截圖來回調整，找出適合 Demo 的呈現方式

我貼出工作台截圖，指出任務、方案、路徑和資源同時展開，很難一眼看出先做什麼。Codex 在 `UI_design` 試作工作台導覽，讓使用者先看到今天的任務，再去看資源或比較方案。接著我請 Codex 用互動展板做一條前後一致的錄影主線，試作內容包含依借用回覆調整下一步、本機草稿儲存與還原，以及可當作影片結尾的開工摘要。

這兩輪試作各自有 commit，但兩筆 commit 都未直接併入本紀錄所對照的 `main`。後續主線由其他分支發展出工作台摘要與儲存等功能，應以主線程式判斷實際行為。 [工作台介面試作 `483cfd5`](https://github.com/zhanghsun/ncu-project-guide/commit/483cfd5) · [展板 Demo 試作 `ccab45f`](https://github.com/zhanghsun/ncu-project-guide/commit/ccab45f)

## 3. 把探索頁整理成可合併的功能

1. **只搬探索頁與必要的流程銜接。** 我請 Codex 從 `main` 建立 `feature/direction-exploration`，把「先找到方向，再開工」和新版區塊配色搬進去，讓確認按鈕接回當時主線的實作工作台。 [移植 commit `8526a9a`](https://github.com/zhanghsun/ncu-project-guide/commit/8526a9a)
2. **改成一頁式選項。** 我希望使用者可以一次選完「目標與成果」及「執行條件」，不用逐題問答。Codex 將九個欄位放進兩組表單，帶入從構想辨識到的值，每項可保留「待確認」或選「其他」自行輸入。
3. **參考膠囊按鈕並減少畫面雜訊。** 我提供按鈕參考圖，將下拉選單改成淺底深框、選中後深底暖金字的可見選項。我也請 Codex 刪除「專案名稱與現有資源」獨立區塊與「Demo 情境模擬」標籤。這些改動與相關測試收在同一個 commit，分支後來經 PR #4 合併至 `main`。 [選項改版 `3e38f9b`](https://github.com/zhanghsun/ncu-project-guide/commit/3e38f9b) · [合併 PR #4](https://github.com/zhanghsun/ncu-project-guide/pull/4)

## 4. 目前 `main` 如何對應這些需求

| 協作時確認的需求 | 截至 `b62f421` 的主線成果 |
| --- | --- |
| 學生先確定方向，再開始做 | 首頁「有點子」可直接進探索，「手上有資源」可先選題再探索。主線後續加入流程導覽，把首頁、選題、探索與工作台串起來。 [首頁](https://github.com/zhanghsun/ncu-project-guide/blob/b62f421/src/home/HomePage.tsx) · [流程導覽 `38ddf84`](https://github.com/zhanghsun/ncu-project-guide/commit/38ddf84) |
| 選項容易掃讀，也能自己輸入 | 探索頁保留兩組九個欄位與膠囊選項。主線後續加入從描述辨識的建議，可逐項採用或一次帶入。「必要功能」也從原本的單選改成複選，可同時補充自訂項目。構想區會顯示已帶入的資源與技能，使用者可點選排除。 [探索頁](https://github.com/zhanghsun/ncu-project-guide/blob/b62f421/src/exploration/Exploration.tsx) · [必要功能複選 `4afa045`](https://github.com/zhanghsun/ncu-project-guide/commit/4afa045) |
| 確認的條件真的進入工作台 | 工作台讀取已確認的期限、預算、使用情境和必要功能，顯示在專案資訊、需求摘要與側欄開場。主線加入六套情境，任務與資源大多由情境模板提供，未匹配的題目目前會套用互動展板模板。 [工作台](https://github.com/zhanghsun/ncu-project-guide/blob/b62f421/src/workbench/Workbench.tsx) · [情境對照](https://github.com/zhanghsun/ncu-project-guide/blob/b62f421/src/data/scenarios/index.ts) |
| Demo 能展示找資源與找隊友 | 主線加入桌球發球機、客語導讀和既有設備選題三條主要示範流程。教師、課程與部分校園資源取自校方公開資料快照。媒合與布告欄用瀏覽器本機儲存同步，可用同一瀏覽器的兩個視窗演示邀請和回覆。 [情境與校園資料 `20a955d`](https://github.com/zhanghsun/ncu-project-guide/commit/20a955d) · [雙視窗媒合 `2f3fe3e`](https://github.com/zhanghsun/ncu-project-guide/commit/2f3fe3e) |

## 5. Demo 的能力範圍與驗證

- 探索建議和工作台對話使用前端規則。工作台的「貼上回覆」會套用該情境預設的重排結果。附件目前只記錄檔名。 [需求模型](https://github.com/zhanghsun/ncu-project-guide/blob/b62f421/src/data/exploration.ts) · [工作台互動](https://github.com/zhanghsun/ncu-project-guide/blob/b62f421/src/workbench/Workbench.tsx)
- 探索草稿與工作台資料存在分頁的 `sessionStorage`，跨視窗的邀請、審核與布告欄則用 `localStorage`。後端、Google 登入、即時查詢與私人雲端工作區另有串接規劃。 [工作台與協作狀態](https://github.com/zhanghsun/ncu-project-guide/blob/b62f421/src/state/DemoContext.tsx) · [後端串接指南](https://github.com/zhanghsun/ncu-project-guide/blob/b62f421/docs/backend-ai-integration.md)
- 開發期間用 Playwright 驗證九組選項、自訂輸入、鍵盤操作、重新整理後的草稿、手機版與工作台銜接。前一輪閱讀 `b62f421` 時，`npm.cmd run build` 也已通過需求模型、個人檔案模型、TypeScript 和正式建置檢查。 [探索瀏覽器測試](https://github.com/zhanghsun/ncu-project-guide/blob/b62f421/scripts/verify-exploration.mjs) · [主線建置指令](https://github.com/zhanghsun/ncu-project-guide/blob/b62f421/package.json)
