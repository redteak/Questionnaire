import { environment } from '../../environments/environment';
import { inject, Injectable, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})

export class AccountService {
  // 後端 API 網址
  private apiUrl = `${environment.apiUrl}/account`;
  private http = inject(HttpClient);

  // 呼叫後端登入 API
  login(account: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${this.apiUrl}/login`,
      { account, password }
    );
  }
  register(
    userName: string,
    account: string,
    password: string
  ): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${this.apiUrl}/register`,
      { userName, account, password }
    );
  }
  constructor() { }

  tokenData !: string;
  isLogin = signal(false);
  isAdmin = signal(false);

  changePermissions(data: string) {
    switch (data) {
      case "admin":
        this.isLogin.set(true);
        this.isAdmin.set(true);
        break;

      case "user":
        this.isLogin.set(true);
        this.isAdmin.set(false);
        break;
      default:
        this.isLogin.set(false);
        this.isAdmin.set(false);
        break;
    }
  }

  token: tokenData[] = [  ];

  fb = inject(FormBuilder);
  surveyList = this.fb.array<FormGroup<any>>([]);

  surveyAnswerData: any[] = [];
  pendingAnswerData: any = null;

  private accountManagementUrl = `${environment.apiUrl}/account`;

  // 查詢所有帳號
  getAllAccounts(): Observable<AccountManagementItem[]> {
    return this.http.get<AccountManagementItem[]>(
      this.accountManagementUrl
    );
  }

  // 新增帳號
  createAccount(
    data: AccountManagementRequest
  ): Observable<AccountManagementItem> {
    return this.http.post<AccountManagementItem>(
      this.accountManagementUrl,
      data
    );
  }

  // 修改帳號
  updateAccount(
    account: string,
    data: AccountManagementRequest
  ): Observable<AccountManagementItem> {
    return this.http.put<AccountManagementItem>(
      `${this.accountManagementUrl}/${encodeURIComponent(account)}`,
      data
    );
  }

  // 啟用或停用帳號
  updateAccountStatus(
    account: string,
    status: number
  ): Observable<AccountManagementItem> {
    return this.http.patch<AccountManagementItem>(
      `${this.accountManagementUrl}/${encodeURIComponent(account)}/status`,
      null,
      { params: { status: status.toString() } }
    );
  }

  // 刪除帳號
  deleteAccount(account: string): Observable<void> {
    return this.http.delete<void>(
      `${this.accountManagementUrl}/${encodeURIComponent(account)}`
    );
  }

}

// 後端登入 API 回傳格式

export interface LoginResponse {
  success: boolean;
  message: string;
  account: string | null;
  userName: string | null;
  permissions: number | null;
  token: string | null;
}


interface tokenData {
  userName: string;
  account: string;
  permissions: string;
  timedata: number;
  token: string;
}


export interface AccountManagementItem {
  account: string;
  userName: string;
  permissions: number;
  status: number;
}

export interface AccountManagementRequest {
  account: string;
  userName: string;
  password?: string;
  permissions: number;
  status: number;
}
