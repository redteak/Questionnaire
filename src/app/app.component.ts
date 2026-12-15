import { Component, inject } from '@angular/core';
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { AccountService } from './@services/account.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {

  // 注入帳號服務與路由服務
  accountService = inject(AccountService);
  router = inject(Router);

  // 登入與管理員狀態
  isLogin = this.accountService.isLogin;
  isAdmin = this.accountService.isAdmin;

  // 登入時不應在這裡清除 Token

  check(): void {
    console.log(this.isAdmin());
  }

  logout(): void {
    if (!confirm('確定要登出嗎？')) {
      return;
    }

    // 清除瀏覽器儲存的登入 Token
    localStorage.removeItem('token');

    // 保留記住帳號功能
    // 不刪除 rememberAccount 或 rememberedAccount

    // 清除目前登入狀態
    this.accountService.changePermissions('');

    // 清除記憶體中的登入資料
    this.accountService.token = [];
    this.accountService.tokenData = '';

    // 返回首頁
    this.router.navigate(['/home']);
  }
}
