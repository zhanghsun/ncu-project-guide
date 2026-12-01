# Microsoft × NCU AI Innovation Demo Day｜AI 協作歷程

**專案**　中大開工指南

**用途**　供團隊整合為 5–7 頁期末報告 PDF

**對照版本**　`main` 的 `b62f421`（Git 提交日期為 2026-12-01）。本文件記錄個人在可見對話中的工作。 [GitHub 專案](https://github.com/zhanghsun/ncu-project-guide) · [主線快照](https://github.com/zhanghsun/ncu-project-guide/tree/b62f421f5d641b39a368fe8618d9780b53ba860c)

## 資料盤點

| 資料 | 實際可檢視的範圍 | 可支持的結論 |
| --- | --- | --- |
| AI 對話 | 本次對話串提供的使用者訊息、Codex 回覆、參考圖及工具執行結果 | 誰提出需求、方案如何被修正，以及對話中實際執行的驗證 |
| 工作區 | 探索頁、需求模型、工作台、測試腳本、既有文件，以及 `.local/` 中可開啟的畫面截圖 | 程式行為、測試覆蓋範圍與介面各階段的樣貌 |
| Git 與 PR | 本機 `main`、`UI_design`、`feature/direction-exploration`，已下載的 `origin/*` 參照、提交差異及合併紀錄。PR #4 可由合併 commit `b269eaa` 核對 | 變更曾在哪個分支實作、哪些 commit 成為主線歷史。Git 不提供 Prompt、AI 回覆或個人分工證據 |
| 尚未取得 | 其他聊天視窗、帳號、電腦中的對話，組員的開發紀錄、未提供的 PR 討論、參考圖原始出處及正式錄影 | 需由本人或組員補交原文、原圖、分工或錄影紀錄。缺少的時間與決策一律待查證 |

## A. 個人工作摘要

我負責提出並調整「專案方向探索」的需求，確定構想輸入與實作工作台之間要有需求確認，並在試作後縮小改版範圍。我以截圖與選項參考圖回饋版面，將逐題探索改成一頁式選填與膠囊選項。我也請 Codex 建立獨立分支、補上測試，並對照主線合併紀錄，區分我的協作成果與後續整合。

## B. AI 工具及使用情境

| 工具 | 有紀錄的用途 |
| --- | --- |
| Codex | 讀取專案、整理需求、提出工作台與 Demo 改善方案、依人工回饋實作、執行驗證，以及協助分支提交與推送。 |

報告中的 AI 協作工具指 Codex。網站側欄與探索建議採前端規則及情境資料，屬於專案本身的展示功能。 [主線需求模型](https://github.com/zhanghsun/ncu-project-guide/blob/b62f421/src/data/exploration.ts) · [主線工作台](https://github.com/zhanghsun/ncu-project-guide/blob/b62f421/src/workbench/Workbench.tsx)

## C. 精選案例

### C1. 縮小改版範圍並接回主線工作台

**功能與我的範圍**　我提出在構想輸入與實作路徑之間加入需求確認，並決定合併範圍。需求的代表 Prompt 與 Codex 回覆見 E1。第一輪由 Codex 試作探索頁與重整後的工作區。我後續明確要求只保留「先找到方向，再開工」，確認後沿用原工作台。

**人工決策與實作**　保留探索與確認功能，收回工作台的改版範圍。Codex 從當時的 `main` 建立 `feature/direction-exploration`，搬入探索頁、路由與必要入口。比對 `4672ece` 和 `8526a9a`，工作台元件與樣式相同。當時的瀏覽器紀錄顯示探索、工作台、布告欄及個人檔案驗證通過。PR #4 後來將該分支合併至 `main`。

**報告價值**　同一功能經過先試作、再由人工縮小範圍，最後可用程式差異和合併紀錄檢查取捨是否落實。 [移植 `8526a9a`](https://github.com/zhanghsun/ncu-project-guide/commit/8526a9a) · [PR #4](https://github.com/zhanghsun/ncu-project-guide/pull/4)

### C2. 逐題探索改為一頁式膠囊選項

**功能與我的範圍**　我提出九個需求欄位、分組及「其他」自訂輸入，並提供膠囊按鈕參考圖。代表 Prompt 與回覆見 E2。逐題版需要在問題與右側輪廓間切換，我因此要求使用者直接在同一頁選取需求。

**人工決策與實作**　Codex 先做兩組下拉選單。我再提供圖片指定按鈕樣式，並要求刪除額外的資源區塊與 Demo 標籤。實作改為可直接點選的膠囊，保留預填、待確認及自訂輸入。當時 Playwright 紀錄顯示九組自訂欄位、鍵盤切換、重新整理後草稿、窄螢幕與工作台銜接皆通過。上述版本進入 `main` 後，必要功能另由 `4afa045` 擴充為可複選，仍可同時輸入自訂項目。

**報告價值**　保留需求、介面圖、迭代前後畫面與操作測試，可具體呈現人工回饋如何修正 AI 第一版。 [一頁式與膠囊選項 `3e38f9b`](https://github.com/zhanghsun/ncu-project-guide/commit/3e38f9b) · [主線複選改動 `4afa045`](https://github.com/zhanghsun/ncu-project-guide/commit/4afa045)

### C3. 展板 Demo 的內容一致性與資源回覆試作

**功能與我的範圍**　我請 Codex 依競賽錄影需求檢視流程，並請它實作挑出的改善。代表對話見 E3。Codex 指出機械手臂構想可能接到展板任務，建議以展板做完整主線，讓需求、器材狀態與下一步相互對應，並以開工摘要收尾。

**人工決策與實作**　我採用這組建議作為 `UI_design` 試作。Codex 保留多區成果，加入可借、暫不可借及資訊不足的處理，並做本機草稿和開工摘要。當時瀏覽器紀錄通過三種回覆、重新整理後還原及摘要流程。該 commit 未進入 `main`。主線後續有多套工作台情境，會帶入部分已確認條件，「貼上回覆」則套用情境預設結果。

**報告價值**　能呈現 AI 發現跨頁矛盾、人工選定展示範圍，以及用不同輸入檢查行為的過程。適合列為有驗證的分支試作。 [試作 `ccab45f`](https://github.com/zhanghsun/ncu-project-guide/commit/ccab45f) · [主線情境對照](https://github.com/zhanghsun/ncu-project-guide/blob/b62f421/src/data/scenarios/index.ts)

## D. 人工決策與驗證方式

| 案例 | 採用、修改或收回的內容 | 查證方式 |
| --- | --- | --- |
| C1 | 採用確認方向的流程，撤回當輪整套工作台置換。原因是我希望在原有流程中只新增一個確認環節。 | 比對原工作台檔案，核查 `b269eaa` 的父提交，並對照當時探索與原工作台的瀏覽器測試。 |
| C2 | 採用選項分組與自訂欄位，依參考圖改掉下拉選單，再移除指定的區塊和標籤。 | 對照下拉與膠囊版截圖。用 Playwright 檢查選取狀態、方向鍵、九組自訂輸入、手機寬度與已確認資料。 |
| C3 | 採用 AI 提出的展板示範主線，在分支起草可借、不可借與未知三種情況。合併時另以 C1 的較小範圍為準。 | 讀取當時測試輸出及腳本，確認反應依回覆有所區別。另核查主線的回覆實作與 Git 祖先關係。 |

「通過」指本對話保留的當時工具輸出。文件整理時核對了檔案、腳本與差異，未重跑上述歷史版本。這些結果支持互動與資料流可運作，實際易用性仍待使用者測試。前次對 `main` 的 `npm.cmd run build` 紀錄顯示需求模型、個人檔案模型、TypeScript 與正式建置通過。

## E. 可引用的原始 Prompt／AI 回覆摘錄

以下文字直接摘自本對話。每段引用只保留與案例相關的句子。

### E1. 保留探索並回接原工作台

**使用者 Prompt 原文摘錄**

> 我只想要多這個確認使用者得先找到方向的這個功能就好 後面的部分就維持修改前的原樣

**Codex 回覆原文摘錄**

> 確認後會接回原本的工作區，方案比較、實作路徑、六類資源與 AI 對話都恢復修改前的樣子。

### E2. 可選、可自訂，再改成膠囊

**使用者 Prompt 原文摘錄**

> 然後可以每個項目都有一個其他的選項 讓使用者可以自己輸入

> 我們想要的選項按鈕大概是長這樣 給你作參考 可以幫我在修改一下我的網站嗎

**Codex 回覆原文摘錄**

> 已把探索頁的九組下拉選單改成參考圖的膠囊按鈕。未選時是淺底深框，選中後是深底暖金字，手機上會自動換行。

### E3. 依照 Demo 建議實作

**使用者 Prompt 原文摘錄**

> 那你可以依照你給我的這幾個建議去修改我的網站嗎 修改後可以讓我的網站變得更好更明確更好使用

**Codex 先前建議原文摘錄**

> 拍片時建議先以「兩週、預算 1,500 元的社團互動展板」為主線，讓輸入、探索回答、任務、資源與詢問信全部對得起來。

**Codex 實作後回覆原文摘錄**

> 可借、暫不可借會產生不同下一步；資訊不足時維持待確認。

## F. GitHub 證據與可用截圖清單

| 案例 | GitHub 證據與檔案 |
| --- | --- |
| C1 | [流程移植 `8526a9a`](https://github.com/zhanghsun/ncu-project-guide/commit/8526a9a)、[主線合併 `b269eaa`](https://github.com/zhanghsun/ncu-project-guide/commit/b269eaa)、[當時的 `src/App.tsx`](https://github.com/zhanghsun/ncu-project-guide/blob/8526a9a/src/App.tsx)。 |
| C2 | [選項改版 `3e38f9b`](https://github.com/zhanghsun/ncu-project-guide/commit/3e38f9b)、[當時的 `src/exploration/Exploration.tsx`](https://github.com/zhanghsun/ncu-project-guide/blob/3e38f9b/src/exploration/Exploration.tsx)、[當時的 `scripts/verify-exploration.mjs`](https://github.com/zhanghsun/ncu-project-guide/blob/3e38f9b/scripts/verify-exploration.mjs)。 |
| C3 | [`UI_design` 試作 `ccab45f`](https://github.com/zhanghsun/ncu-project-guide/commit/ccab45f)、[試作的 `src/data/panelJourney.ts`](https://github.com/zhanghsun/ncu-project-guide/blob/ccab45f/src/data/panelJourney.ts)、[試作的 `scripts/verify-panel-journey.mjs`](https://github.com/zhanghsun/ncu-project-guide/blob/ccab45f/scripts/verify-panel-journey.mjs)、[對照 `main` 的 `src/workbench/Workbench.tsx`](https://github.com/zhanghsun/ncu-project-guide/blob/b62f421/src/workbench/Workbench.tsx)。 |

| 可用圖 | 位置與排版建議 |
| --- | --- |
| 逐題版與專案輪廓 | `.local/exploration-colors-desktop.png`。已查看，適合作 C1 或 C2 的早期介面圖。 |
| 一頁式下拉版與膠囊版 | `.local/exploration-choice-layout.png`、`.local/exploration-pill-options.png`。兩張均已查看，可並排說明 C2 的介面變化。截圖取自開發過程，畫面細節以當時版本為準。 |
| 膠囊按鈕參考圖 | 本對話中「我們想要的選項按鈕大概是長這樣」訊息的附件。可見畫面，原始檔與出處待使用者補交。 |
| 展板開工摘要 | `.local/panel-launch-summary.png`。已查看，圖說應標為 C3 的 `UI_design` 分支試作。 |
| 原始 Prompt 與 AI 回覆截圖 | 本對話對應 E1–E3 的訊息。目前可引用原文，PDF 所需的畫面擷取由團隊補上。 |

本機 `.local/` 圖片位於 Git 忽略目錄，團隊排版時需另外取得圖片檔。

## G. 待人工查證／需補充的資訊

- 補上 E1–E3 的對話截圖或匯出，保留問題與回覆上下文。若要在圖說標註日期，請以原始聊天時間核對。Git 日期只對應提交。
- 若報告要使用膠囊參考圖，請補上原圖來源與使用許可。正式錄影是否採用展板摘要或其他流程，請以影片成品或錄影腳本確認。
- 請組員確認主線後續的複選、工作台與雙視窗媒合由誰主導，以及是否有獨立 AI 對話證據。現有紀錄只能確認功能進入主線。
- 若要宣稱操作更快或更易懂，需補做使用者測試並記錄人數、任務與結果。若要展示主線成果，建議另截 `main` 的同一流程，避免把試作截圖當作最終畫面。

## PDF 收錄排序

| 排名 | 案例 | 代表性、人工判斷與可查證性 |
| --- | --- | --- |
| 1 | C2 一頁式膠囊選項 | 有明確的使用者回饋、參考圖、前後畫面、操作測試與合併紀錄。最適合以一組前後對照說明人機分工。 |
| 2 | C1 縮小改版範圍 | 能清楚呈現人工如何決定保留範圍，並藉由檔案差異與 PR 證明這項決策進入主線。 |
| 3 | C3 展板流程試作 | 有具體錯誤與測試紀錄。成果屬分支試作，適合作為補充材料。 |

**建議團隊 PDF 優先收錄 C2、C1。** C2 可放一組介面前後對照與一組 Prompt／回覆，C1 可放合併前後的範圍比較與 PR 證據。
