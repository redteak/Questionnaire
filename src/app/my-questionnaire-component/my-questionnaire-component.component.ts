import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AccountService } from '../@services/account.service';
import { QuizService, QuizDetail } from '../@services/quiz.service';

@Component({
  selector: 'app-my-questionnaire-component',
  standalone: true,
  imports: [],
  templateUrl: './my-questionnaire-component.component.html',
  styleUrl: './my-questionnaire-component.component.scss'
})
export class MyQuestionnaireComponentComponent implements OnInit {

  router = inject(Router);
  accountService = inject(AccountService);
  quizService = inject(QuizService);

  accountData = this.accountService.token.find(item =>
    item.token === String(localStorage.getItem('token'))
  );

  surveyData: QuizDetail[] = [];

  currentPage = 1;
  pageSize = 6;
  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadSurveys();
  }

  // 從後端取得所有問卷
  loadSurveys(): void {
    this.loading = true;
    this.errorMessage = '';

    this.quizService.getAllQuizzes().subscribe({
      next: (response) => {
        if (!response.success || !response.data) {
          this.errorMessage = response.message || '取得問卷失敗';
          this.loading = false;
          return;
        }

        // 管理員可以查看全部；一般使用者只看自己建立的問卷
        const allSurveys = response.data;

        this.surveyData =
          this.accountData?.permissions === 'admin'
            ? allSurveys
            : allSurveys.filter(survey =>
              survey.surveyCreatorId === this.accountData?.account
            );

        // 重新計算頁數後，避免停留在不存在的頁碼
        if (this.currentPage > this.totalPages) {
          this.currentPage = Math.max(1, this.totalPages);
        }

        this.loading = false;
      },
      error: (error) => {
        console.error('取得問卷列表失敗：', error);
        this.errorMessage = '無法取得問卷，請確認後端服務是否正常';
        this.loading = false;
      }
    });
  }

  get totalPages(): number {
    return Math.ceil(this.surveyData.length / this.pageSize);
  }

  get currentSurveys(): QuizDetail[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.surveyData.slice(start, start + this.pageSize);
  }

  changePage(page: number): void {
    if (page < 1 || page > this.totalPages) {
      return;
    }

    this.currentPage = page;
  }

  getSurveyStatus(survey: QuizDetail): string {
    // 未發布時，優先顯示未發布
    if (survey.isPublished === false) {
      return '未發布';
    }

    if (!survey.startDate || !survey.endDate) {
      return '';
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const start = new Date(`${survey.startDate}T00:00:00`);
    const end = new Date(`${survey.endDate}T00:00:00`);

    if (today < start) {
      return '尚未開始';
    }

    if (today > end) {
      return '已結束';
    }

    return '進行中';
  }

  createSurvey(): void {
    this.router.navigate(['/create-survey']);
  }

  previewSurvey(survey: QuizDetail): void {
    this.router.navigate(['/survey-preview', survey.id]);
  }

  editSurvey(survey: QuizDetail): void {
    this.router.navigate(['/create-survey', survey.id]);
  }

  changeSurveys(survey: QuizDetail): void {
    this.router.navigate(['/questionnaire-result', survey.id]);
  }

  copySurvey(surveyId: number): void {
    this.router.navigate(['/create-survey'], {
      queryParams: {
        copyId: surveyId
      }
    });
  }

  // 刪除問卷
  deleteSurvey(survey: QuizDetail): void {
    // 刪除前再次確認
    if (!confirm(`確定要刪除問卷「${survey.title}」嗎？此操作無法復原。`)) {
      return;
    }

    this.quizService.deleteQuiz(survey.id).subscribe({
      next: (response) => {
        if (!response.success) {
          alert(response.message || '刪除問卷失敗');
          return;
        }

        alert('刪除問卷成功');

        // 重新取得問卷列表
        this.loadSurveys();
      },
      error: (error) => {
        console.error('刪除問卷失敗：', error);
        alert(error?.error?.message || '刪除問卷失敗，請稍後再試');
      }
    });
  }
}
