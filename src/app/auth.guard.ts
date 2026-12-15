import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AccountService } from './@services/account.service';

// 檢查是否已登入
export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const accountService = inject(AccountService);

  // 檢查 Token
  const token = localStorage.getItem('token');

  // 沒有 Token，代表目前沒有登入憑證
  if (!token) {
    alert('尚未登入，請先登入');
    return router.createUrlTree(['/home']);
  }

  // 有 Token，允許通過登入檢查
  return true;
};

// 檢查是否為管理員
export const adminGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const accountService = inject(AccountService);

  const token = localStorage.getItem('token');

  // 沒有 Token
  if (!token) {
    alert('尚未登入，請先登入');
    return router.createUrlTree(['/home']);
  }

  // 不是管理員
  if (!accountService.isAdmin()) {
    alert('權限不足，只有管理員可以進入此頁面');
    return router.createUrlTree(['/home']);
  }

  return true;
};
