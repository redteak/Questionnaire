# GitHub Pages 部署

此專案已加入 GitHub Actions 自動部署設定。Repository 名稱會自動用於 Angular `base-href`，並建立 `404.html` 作為 Angular Router 的 SPA fallback。

## 部署前必做

1. 開啟 `src/environments/environment.production.ts`。
2. 將 `https://YOUR-BACKEND-DOMAIN/api` 改成正式 Spring Boot API 的 HTTPS 網址。若後端尚未部署，前端頁面仍可部署，但登入、問卷讀取及送出等 API 功能不會正常運作。
3. 將專案推送到 GitHub 的 `master` 或 `main` 分支。
4. 在 GitHub Repository 的 **Settings → Pages → Build and deployment → Source** 選擇 **GitHub Actions**。
5. 到 **Actions** 確認 `Deploy Angular to GitHub Pages` 工作成功。

## 本機開發

`environment.ts` 保留本機 API `http://localhost:8083/api`，因此 `ng serve` 仍會連回本機 Spring Boot。

## 注意

- 正式 API 必須使用 HTTPS，否則瀏覽器會因 Mixed Content 阻擋 HTTPS 網頁呼叫 HTTP API。
- 後端 CORS 必須允許 GitHub Pages 網域。
- 請勿把資料庫密碼、JWT Secret 或其他後端機密放進 Angular environment；前端設定會公開給所有訪客。
- GitHub Actions 會在每次推送至 `master` 或 `main` 時自動重新部署。
