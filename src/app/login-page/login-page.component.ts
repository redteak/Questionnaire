import { Component, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';

import { AccountService } from './../@services/account.service';


@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [
    ReactiveFormsModule
  ],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.scss'
})
export class LoginPageComponent {

  // ==============================
  // 注入服務
  // ==============================

  accountService = inject(AccountService);
  router = inject(Router);
  fb = inject(FormBuilder);


  // ==============================
  // 登入相關
  // ==============================

  showPassword = false;

  // 登入時間
  nowTime = new Date().getTime();


  // ==============================
  // 註冊視窗
  // ==============================

  showRegisterModal = false;


  // ==============================
  // 登入表單
  // ==============================

  loginForm = this.fb.group({

    account: [
      '',
      Validators.required
    ],

    password: [
      '',
      Validators.required
    ],

    rememberAccount: [
      false
    ]

  });


  // ==============================
  // 註冊表單
  // ==============================

  registerForm = this.fb.group({

    userName: [
      '',
      [
        Validators.required,
        this.noWhitespace
      ]
    ],

    account: [
      '',
      [
        Validators.required,
        this.noWhitespace
      ]
    ],

    password: [
      '',
      [
        Validators.required,
        this.noWhitespace
      ]
    ]

  });


  // ==================================================
  // 初始化
  // ==================================================


  ngOnInit(): void {
    const rememberAccount = localStorage.getItem('rememberAccount');

    if (rememberAccount === 'true') {
      const rememberedAccount = localStorage.getItem('rememberedAccount');

      if (rememberedAccount) {
        this.loginForm.patchValue({
          account: rememberedAccount,
          rememberAccount: true
        });
      }
    }
  }



  // ==================================================
  // 登入
  // ==================================================


  Login(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      alert('帳號 / 密碼不能為空');
      return;
    }

    const formData = this.loginForm.getRawValue();
    const account = formData.account?.trim() ?? '';
    const password = formData.password ?? '';

    // 呼叫後端 API 驗證帳號與密碼
    this.accountService.login(account, password).subscribe({
      next: (response) => {
        // 登入失敗
        if (!response.success) {
          alert(response.message);
          return;
        }

        // 確認後端有回傳必要資料
        if (
          !response.account ||
          !response.userName ||
          response.permissions === null ||
          !response.token
        ) {
          alert('登入資料不完整，請稍後再試');
          return;
        }

        // 將資料庫權限轉成前端使用的字串
        const permissions =
          response.permissions === 1 ? 'admin' :
            response.permissions === 0 ? 'user' : null;

        if (!permissions) {
          alert('帳號權限設定錯誤，請聯絡管理員');
          return;
        }

        // 更新前端登入狀態
        this.accountService.changePermissions(permissions);

        // 使用後端回傳的 JWT Token，不再自行產生假 Token
        const token = response.token;

        this.accountService.tokenData = token;
        localStorage.setItem('token', token);
        localStorage.setItem(
          'rememberAccount',
          String(formData.rememberAccount)
        );

        // 記住帳號時，只記錄帳號，不記錄密碼
        if (formData.rememberAccount) {
          localStorage.setItem('rememberedAccount', response.account);
        } else {
          localStorage.removeItem('rememberedAccount');
        }

        // 儲存前端登入狀態資料
        this.accountService.token.unshift({
          userName: response.userName,
          account: response.account,
          permissions: permissions,
          timedata: new Date().getTime(),
          token: token
        });

        alert('登入成功');
        this.router.navigate(['/home']);
      },

      error: (error) => {
        console.error('登入 API 錯誤：', error);
        alert('無法連線至登入伺服器，請確認後端是否正常啟動');
      }
    });
  }



  // ==================================================
  // 根據權限切換頁面
  // ==================================================

  changePage(data: string): void {

    if (data === 'admin') {

      this.accountService.changePermissions(
        data
      );

      this.router.navigate([
        '/home'
      ]);

    }

    else if (data === 'user') {

      this.accountService.changePermissions(
        data
      );

      this.router.navigate([
        '/home'
      ]);

    }

  }


  // ==================================================
  // 忘記密碼
  // ==================================================

  forgotPassword(): void {

    alert(
      '請聯絡管理員重設密碼'
    );

  }


  // ==================================================
  // 開啟註冊視窗
  // ==================================================

  openRegister(): void {

    // 清空註冊表單
    this.registerForm.reset();

    // 開啟 Modal
    this.showRegisterModal = true;

  }


  // ==================================================
  // 關閉註冊視窗
  // ==================================================

  closeRegister(): void {

    this.showRegisterModal = false;

  }


  // ==================================================
  // 註冊
  // ==================================================

  register(): void {
    alert("註冊功能關閉 請聯絡平台管理員");
    // // 檢查表單是否通過驗證
    // if (this.registerForm.invalid) {
    //   this.registerForm.markAllAsTouched();
    //   return;
    // }

    // // 取得表單資料
    // const formData = this.registerForm.getRawValue();

    // const userName = formData.userName?.trim() ?? '';
    // const account = formData.account?.trim() ?? '';
    // const password = formData.password ?? '';

    // // 再次確認必要資料是否為空
    // if (
    //   userName === '' ||
    //   account === '' ||
    //   password.trim() === ''
    // ) {
    //   alert('姓名、帳號、密碼不能為空');
    //   return;
    // }

    // // 呼叫後端註冊 API
    // this.accountService.register(
    //   userName,
    //   account,
    //   password
    // ).subscribe({

    //   // 後端有正常回應
    //   next: (response) => {

    //     // 註冊失敗，例如帳號已存在

    //     if (!response.success) {

    //       // 顯示後端回傳的錯誤訊息
    //       alert(response.message || '註冊失敗，請稍後再試');

    //       // 如果是帳號重複，也標記帳號欄位
    //       if (
    //         response.message?.includes('帳號') &&
    //         response.message?.includes('註冊')
    //       ) {
    //         this.registerForm
    //           .get('account')
    //           ?.setErrors({
    //             ...this.registerForm.get('account')?.errors,
    //             duplicate: true
    //           });
    //       }

    //       return;
    //     }


    //     // 註冊成功
    //     alert('註冊成功！');

    //     // 關閉註冊視窗
    //     this.closeRegister();

    //   },

    //   // 後端連線或請求發生錯誤
    //   error: (error) => {

    //     console.error('註冊 API 錯誤：', error);

    //     alert('註冊失敗，請確認後端伺服器是否正常啟動');

    //   }

    // });

  }


  // ==================================================
  // 禁止輸入空白
  // ==================================================

  preventSpace(
    event: KeyboardEvent,
    controlName: 'userName' | 'account' | 'password'
  ): void {

    if (event.key === ' ') {
      event.preventDefault();
    }

    this.checkWhitespace(controlName);
  }


  checkWhitespace(
    controlName: 'userName' | 'account' | 'password'
  ): void {

    const control = this.registerForm.get(controlName);

    if (!control) {
      return;
    }

    const value = control.value ?? '';

    if (/\s/.test(value)) {

      control.setErrors({
        ...control.errors,
        whitespace: true
      });

    } else {

      if (control.hasError('whitespace')) {

        const errors = {
          ...control.errors
        };

        delete errors['whitespace'];

        control.setErrors(
          Object.keys(errors).length > 0
            ? errors
            : null
        );

      }

    }

  }


  // ==================================================
  // 防止整個欄位只有空白
  // ==================================================

  noWhitespace(
    control: AbstractControl
  ): ValidationErrors | null {

    const value =
      control.value;


    if (
      typeof value === 'string' &&
      value.trim() === ''
    ) {

      return {
        whitespace: true
      };

    }


    return null;

  }

}
