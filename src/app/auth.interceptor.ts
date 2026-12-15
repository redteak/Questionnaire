import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // 從 localStorage 取得登入時儲存的 JWT
  const token = localStorage.getItem('token');

  // 沒有 Token，就直接送出原本的請求
  if (!token) {
    return next(req);
  }

  // 有 Token，就在請求標頭加入 Authorization
  const authReq = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(authReq);
};
