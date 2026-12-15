import { environment } from '../../environments/environment';

import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
// 問卷題目資料
interface Question {
  id: number;
  title: string;
  type: string;
  isRequired: boolean;
  options: any[];
}

// 後端回傳的單筆問卷資料
interface Survey {
  id: number;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  isPublished: boolean;
  allowMultipleSubmissions: boolean;
  icon: string;
  answerTime: number;
  surveyCreator: string;
  questions: Question[];
}

// 後端 API 回應格式
interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

@Component({
  selector: 'app-questionnaire-list-component',
  imports: [FormsModule],
  templateUrl: './questionnaire-list-component.component.html',
  styleUrl: './questionnaire-list-component.component.scss'
})
export class QuestionnaireListComponentComponent implements OnInit {

  http = inject(HttpClient);
  router = inject(Router);

  // 存放從後端取得的問卷
  surveys: Survey[] = [];
  // 已填寫過的問卷 ID
  answeredSurveyIds = new Set<number>();

  // 正在查詢已填寫狀態
  checkingAnswered = false;
  // 日期篩選
  showDatePicker = false;
  pageSize = 6;
  currentPage = 1;
  startDate = '';
  endDate = '';

  // 頁面初始化時，取得 SQL 問卷資料
  ngOnInit(): void {
    this.getSurveys();
  }

  // 呼叫後端 API
  // 呼叫後端 API，取得問卷與目前使用者的填寫狀態
  getSurveys(): void {
    this.http.get<ApiResponse<Survey[]>>(
      `${environment.apiUrl}/quiz/list`
    ).subscribe({
      next: response => {
        if (!response.success) {
          return;
        }

        this.surveys = response.data ?? [];
        this.currentPage = 1;
        this.answeredSurveyIds.clear();

        // 沒有問卷就不需要繼續查詢
        if (this.surveys.length === 0) {
          return;
        }

        this.checkingAnswered = true;

        // 分別查詢每一份問卷是否已經填寫
        const requests = this.surveys.map(survey =>
          this.http.get<ApiResponse<boolean>>(
            `${environment.apiUrl}/quiz/${survey.id}/answered`
          )
        );

        forkJoin(requests).subscribe({
          next: results => {
            results.forEach((result, index) => {
              const survey = this.surveys[index];

              if (
                result.success &&
                result.data === true
              ) {
                this.answeredSurveyIds.add(survey.id);
              }
            });

            this.checkingAnswered = false;
          },

          error: error => {
            this.checkingAnswered = false;

            console.error(
              '查詢問卷填寫狀態失敗：',
              error
            );
          }
        });
      },

      error: error => {
        console.error('取得問卷列表失敗：', error);
      }
    });
  }

  // 判斷問卷狀態

  getSurveyStatus(survey: Survey): string {
    // 未發布的問卷優先顯示未發布
    if (!survey.isPublished) {
      return '未發布';
    }

    const now = new Date();
    const today =
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    if (today < survey.startDate) {
      return '尚未開始';
    }

    if (today > survey.endDate) {
      return '已結束';
    }

    return '進行中';
  }


  // 將後端的 Unicode 碼位轉成真正的 Emoji

  displayIcon(icon: string | null | undefined): string {
    if (icon === '1F4BC') {
      return '💼';
    }

    if (icon === '1F4DD') {
      return '📝';
    }

    if (icon === '1F4CB') {
      return '📋';
    }

    if (icon === '1F4A1') {
      return '💡';
    }

    if (icon === '2764 FE0F') {
      return '❤️';
    }

    if (icon === '1F3AF') {
      return '🎯';
    }

    return '📝';
  }


  // 日期區間篩選


  get filteredSurveys(): Survey[] {
    return this.surveys.filter(survey => {

      // 隱藏尚未發布的問卷
      if (!survey.isPublished) return false;

      // 保留原本的日期區間篩選
      if (this.startDate && survey.startDate < this.startDate) {
        return false;
      }

      if (this.endDate && survey.endDate > this.endDate) {
        return false;
      }

      return true;
    });
  }



  // 計算總頁數
  get totalPages(): number {
    return Math.max(
      1,
      Math.ceil(this.filteredSurveys.length / this.pageSize)
    );
  }

  // 取得目前頁面的問卷
  get currentSurveys(): Survey[] {
    const start = (this.currentPage - 1) * this.pageSize;
    const end = start + this.pageSize;

    return this.filteredSurveys.slice(start, end);
  }

  // 切換頁數
  changePage(page: number): void {
    if (page < 1 || page > this.totalPages) {
      return;
    }

    this.currentPage = page;
  }

  // 開始填寫或查看結果
  changeSurveys(
    surveyStatus: string,
    surveyId: number
  ): void {
    if (surveyStatus === '未發布') {
      return;
    }
    if (surveyStatus === '進行中') {
      const survey = this.surveys.find(
        item => item.id === surveyId
      );

      if (!survey) {
        return;
      }

      if (this.checkingAnswered) {
        alert('正在確認填寫狀態，請稍後再試');
        return;
      }

      // 已填寫也可以進入，後續由填寫頁載入舊回答
      this.router.navigate([
        '/user-answer-page',
        surveyId
      ]);

      // 還在查詢填寫狀態時，不允許進入
      if (this.checkingAnswered) {
        alert('正在確認填寫狀態，請稍後再試');
        return;
      }

    } else if (surveyStatus === '已結束') {
      this.router.navigate([
        '/questionnaire-result',
        surveyId
      ]);
    }
  }
}
