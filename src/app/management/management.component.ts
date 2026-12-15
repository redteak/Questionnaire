import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { AccountService, AccountManagementItem, AccountManagementRequest } from '../@services/account.service';

interface ManagementAccount {
  userName: string;
  account: string;
  permissions: 'admin' | 'user';
  status: 'active' | 'inactive';
}

@Component({
  selector: 'app-management',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule],
  templateUrl: './management.component.html',
  styleUrl: './management.component.scss'
})
export class ManagementComponent implements OnInit {
  fb = inject(FormBuilder);
  accountService = inject(AccountService);

  accountForm = this.fb.nonNullable.group({
    userName: ['', Validators.required],
    account: ['', Validators.required],
    password: [''],
    permissions: ['user', Validators.required],
    status: ['active', Validators.required]
  });

  accountsFromApi: AccountManagementItem[] = [];
  isLoadingAccounts = false;
  accountError = '';
  saveError = '';

  showModal = false;
  modalMode: 'add' | 'edit' = 'add';
  editAccountName = '';

  searchText = '';
  currentPage = 1;
  pageSize = 6;

  ngOnInit(): void {
    this.loadAccounts();
  }

  loadAccounts(): void {
    this.isLoadingAccounts = true;
    this.accountError = '';

    this.accountService.getAllAccounts().subscribe({
      next: data => {
        this.accountsFromApi = data;
        this.isLoadingAccounts = false;
        this.currentPage = Math.min(this.currentPage, Math.max(1, this.totalPages));
      },
      error: error => {
        this.isLoadingAccounts = false;
        this.accountError = error.status === 401
          ? '登入已失效，請重新登入。'
          : error.status === 403
            ? '你沒有管理帳號的權限。'
            : '載入帳號失敗，請確認後端服務是否正常。';
      }
    });
  }

  private toManagementAccount(account: AccountManagementItem): ManagementAccount {
    return {
      account: account.account,
      userName: account.userName,
      permissions: account.permissions === 1 ? 'admin' : 'user',
      status: account.status === 1 ? 'active' : 'inactive'
    };
  }

  get filteredAccounts(): ManagementAccount[] {
    const keyword = this.searchText.trim().toLowerCase();

    return this.accountsFromApi
      .map(account => this.toManagementAccount(account))
      .filter(account =>
        !keyword ||
        account.userName.toLowerCase().includes(keyword) ||
        account.account.toLowerCase().includes(keyword)
      );
  }

  get totalPages(): number {
    return Math.ceil(this.filteredAccounts.length / this.pageSize);
  }

  get currentAccounts(): ManagementAccount[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredAccounts.slice(start, start + this.pageSize);
  }

  addAccount(): void {
    this.modalMode = 'add';
    this.editAccountName = '';
    this.saveError = '';

    this.accountForm.reset({
      userName: '',
      account: '',
      password: '',
      permissions: 'user',
      status: 'active'
    });

    this.accountForm.controls.account.enable();
    this.accountForm.controls.permissions.enable();
    this.accountForm.controls.status.enable();
    this.accountForm.controls.password.setValidators(Validators.required);
    this.accountForm.controls.password.updateValueAndValidity();

    this.showModal = true;
  }

  editAccount(index: number): void {
    const account = this.currentAccounts[index];
    if (!account) return;

    this.modalMode = 'edit';
    this.editAccountName = account.account;
    this.saveError = '';

    this.accountForm.reset({
      userName: account.userName,
      account: account.account,
      password: '',
      permissions: account.permissions,
      status: account.status
    });

    this.accountForm.controls.account.disable();
    this.accountForm.controls.password.clearValidators();
    this.accountForm.controls.password.updateValueAndValidity();

    const isCurrent = this.isCurrentUser(account);
    this.accountForm.controls.status[isCurrent ? 'disable' : 'enable']();
    this.accountForm.controls.permissions[isCurrent ? 'disable' : 'enable']();

    this.showModal = true;
  }

  saveAccount(): void {
    this.saveError = '';
    if (this.accountForm.invalid) {
      this.accountForm.markAllAsTouched();
      return;
    }

    const formData = this.accountForm.getRawValue();
    const request: AccountManagementRequest = {
      account: this.modalMode === 'edit' ? this.editAccountName : formData.account.trim(),
      userName: formData.userName.trim(),
      permissions: formData.permissions === 'admin' ? 1 : 0,
      status: formData.status === 'active' ? 1 : 0
    };

    if (formData.password.trim()) request.password = formData.password;

    if (this.modalMode === 'add' && !request.password) {
      this.accountForm.controls.password.markAsTouched();
      this.saveError = '請輸入密碼。';
      return;
    }

    const request$ = this.modalMode === 'add'
      ? this.accountService.createAccount(request)
      : this.accountService.updateAccount(this.editAccountName, request);

    request$.subscribe({
      next: () => {
        this.closeModal();
        this.loadAccounts();
      },
      error: error => {
        this.saveError = error.status === 401
          ? '登入已失效，請重新登入。'
          : error.status === 403
            ? '你沒有執行此操作的權限。'
            : error.status === 409
              ? '此帳號已存在。'
              : error.status === 400
                ? error.error?.message || '資料格式不正確，請檢查輸入內容。'
                : '儲存失敗，請確認後端服務或稍後再試。';
      }
    });
  }

  closeModal(): void {
    this.showModal = false;
    this.editAccountName = '';
    this.saveError = '';
    this.accountForm.controls.account.enable();
    this.accountForm.controls.permissions.enable();
    this.accountForm.controls.status.enable();
  }

  isCurrentUser(account: { account: string }): boolean {
    const loginToken = localStorage.getItem('token');
    if (!loginToken) return false;

    const currentUser = this.accountService.token.find(item => item.token === loginToken);
    return currentUser?.account === account.account;
  }

  toggleStatus(account: ManagementAccount): void {
    if (this.isCurrentUser(account)) {
      alert('無法停用目前登入的管理員帳號');
      return;
    }

    const newStatus = account.status === 'active' ? 0 : 1;
    const actionText = newStatus === 0 ? '停用' : '啟用';

    if (!confirm(`確定要${actionText}帳號「${account.account}」嗎？`)) return;

    this.accountService.updateAccountStatus(account.account, newStatus).subscribe({
      next: () => this.loadAccounts(),
      error: error => alert(
        error.status === 401
          ? '登入已失效，請重新登入。'
          : error.status === 403
            ? '你沒有執行此操作的權限。'
            : error.error?.message || `${actionText}帳號失敗。`
      )
    });
  }

  deleteAccount(account: ManagementAccount): void {
    if (this.isCurrentUser(account)) {
      alert('無法刪除目前登入的帳號');
      return;
    }

    const confirmed = confirm(
      `確定要刪除帳號「${account.account}」嗎？\n請注意：依照資料庫外鍵設定，可能連帶刪除該帳號建立的問卷。`
    );
    if (!confirmed) return;

    this.accountService.deleteAccount(account.account).subscribe({
      next: () => this.loadAccounts(),
      error: error => alert(
        error.status === 401
          ? '登入已失效，請重新登入。'
          : error.status === 403
            ? '你沒有執行此操作的權限。'
            : error.error?.message || '刪除帳號失敗。'
      )
    });
  }

  searchAccount(): void {
    this.currentPage = 1;
  }

  changePage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
  }

  getPermissionText(permission: string): string {
    return permission === 'admin' ? '管理員' : '使用者';
  }
}
