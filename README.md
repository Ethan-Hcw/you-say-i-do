# 你說我做大家猜

用手機主持的教會小組破冰遊戲。題庫沿用原版，共有日常行為 16 題、動物模仿 8 題、教會生活 12 題、聖經故事 10 題、爆笑情境 12 題。

## 現場玩法

1. 選擇題目分類或「全部題目」，按「隨機抽題」。
2. 把手機交給 A，由 A 按「顯示題目」。看完後藏起答案，再按「開始計時」。
3. A 用口頭指令引導 B 做動作，其他人負責搶答。猜中或時間到就換人、抽下一題。

每題可選 30、45、60 秒，預設 45 秒。切換分類時會保留全場抽題紀錄。同一分頁重新整理會保留進度與倒數，並藏起題目。「重置遊戲」可重新使用所有題目。

## 本機執行

把 `index.html`、`style.css`、`questions.js` 和 `game.js` 放在同一個資料夾，直接用瀏覽器開啟 `index.html`。網頁使用原生 HTML、CSS 與 JavaScript，無需安裝套件或啟動後端。

## 部署到 GitHub Pages

1. 建立獨立的 `you-say-i-do` 儲存庫。使用 GitHub Free 時，請建立公開儲存庫。
2. 將上述四個檔案和這份 README 上傳至 `main` 分支的根目錄。
3. 在該儲存庫開啟 **Settings → Pages**，將 **Source** 設為 **Deploy from a branch**。
4. 選擇 **main** 與 **/(root)**，點 **Save**。
5. 等待 **Actions** 裡的 Pages 部署完成，再從 **Settings → Pages** 的 **Visit site** 開啟。獨立專案的預設網址格式為 `https://帳號.github.io/you-say-i-do/`。

[GitHub Pages 官方部署說明](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
