# IODL 設備自動預約 V3

純 HTML/CSS/JavaScript，GitHub Pages 可直接部署。需 Google Sheets API 及 OAuth Web Client ID。僅在管理者允許自動化、符合預約規範時使用。程式不會自動搶跑、輪詢或重複寫入。

## 部署
1. 解壓縮 ZIP，將 index.html、style.css、config.js、logic.js、app.js（及本 README）上傳 GitHub repository 根目錄，例如 iodl-booking。
2. Repository > Settings > Pages > Deploy from a branch > main > /(root) > Save。
3. Google Cloud Console (https://console.cloud.google.com/) 建立專案，APIs & Services > Library，啟用 Google Sheets API。
4. Google Auth Platform > Branding 設定應用程式名稱及電子郵件；Audience 選符合實際使用者的 Internal 或 External。External 測試模式須加入每位測試使用者的 Google 帳號。Data Access 加入 https://www.googleapis.com/auth/spreadsheets（此權限可讀寫授權帳號有權存取的試算表，並非只限這一份）。
5. Google Auth Platform > Clients > Create Client > Web application，Authorized JavaScript origins 填 https://你的帳號.github.io （不要填 repository 路徑；不是 redirect URI）。若本機測試，另加 http://localhost 和 http://localhost:8000。使用彈出式 token 授權，不需要設定 redirect URI。
6. Client ID 已嵌入 config.js，網站不再要求輸入。若更換 OAuth 專案，修改該檔案即可。若公開 repository 不希望暴露試算表網址，把 config.js 的 spreadsheetUrl 改成空字串。不要上傳任何 OAuth secret、access token、真實預約資料或原始試算表。
7. 使用 Google 帳號登入並授權，需有試算表編輯權限。先使用副本（Google 試算表格式）測試，切勿直接在共用正式表測試。GitHub Pages 發布不會授予 Google Sheets 存取權。

## 使用方式
輸入連結 > Google 授權並讀取設備 > 選設備、日期、起訖時間，輸入本人預約內容 > 新增其他項目 > 可先預覽 > 勾選管理者允許、規則及競爭風險聲明 > 確認並開始自動填寫。不再出現確認彈窗。程式重新讀取日期、時間及格子占用狀態，只向目前空白的儲存格送出 RAW 文字，再讀取驗證結果。已占用、公式、註記均跳過。每次最多 200 格。重複目標拒絕送出。

## 格式及限制
- 僅支援範本中六個具名設備。日期第 1 列、星期第 2 列、時段 A3:A22（陀螺轉台 A3:A8）。自動辨識第 1 列完整日期或數值日期序號及可用欄位，不依賴固定週次。讀到不符版型或合併預約格則停止。
- 夜間時段依範本排列，假設一個日期欄由當天早上延續至翌日早上。管理者須確認此日期歸屬。跨多個日期欄時新增多筆項目。
- 此版本只支援 Asia/Taipei 試算表時區。若正式試算表不同、增加額外表頭或變動結構，會拒絕或需修改程式；不要在未確認版型前操作。
- 不會判斷個人歷史額度、橘色時段、認證、特殊優先權、是否遇停電、管理員保留的空格等。須自行遵守公告。空白不代表有預約資格。
- Sheets API 讀取和寫入不具原子式「只在空白時寫入」條件，無法保證其他人同時編輯時絕不覆蓋。需要嚴格防覆蓋時應由表格管理者提供統一寫入入口，禁止繞過入口並做伺服器端鎖定。僅有 Apps Script 鎖也無法鎖住人工直接編輯。
- 網頁必須開啟且 OAuth 有效；不支援背景、定時或輪詢。授權過期可重新登入。日期使用自由日曆選擇，更新或重新授權時保留日期；執行時讀取最新日期欄位，尚未出現的日期跳過，其他項目繼續。若第二次讀取時欄位移動或消失，停止寫入。
- 測試：node test.cjs（本機邏輯測試，不需 npm install）。未取得真實 Google OAuth token，未進行線上寫入測試。

## 官方文件
- https://developers.google.com/identity/oauth2/web/guides/use-token-model
- https://developers.google.com/workspace/guides/configure-oauth-consent
- https://developers.google.com/workspace/guides/create-credentials
- https://developers.google.com/workspace/sheets/api/guides/values
- https://docs.github.com/en/pages/quickstart
