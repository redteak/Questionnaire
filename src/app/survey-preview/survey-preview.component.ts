import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import {
  QuizService,
  QuizDetail
} from '../@services/quiz.service';

@Component({
  selector: 'app-survey-preview',
  standalone: true,
  imports: [],
  templateUrl: './survey-preview.component.html',
  styleUrl: './survey-preview.component.scss'
})
export class SurveyPreviewComponent implements OnInit {

  // 注入服務
  quizService = inject(QuizService);
  activaterouter = inject(ActivatedRoute);
  router = inject(Router);

  // 問卷 ID
  surveyId = '';

  // 問卷資料
  surveyData: any = null;

  // 載入狀態
  loading = false;

  // 錯誤訊息
  errorMessage = '';

  // ==============================
  // 初始化
  // ==============================

  ngOnInit(): void {

    this.surveyId =
      this.activaterouter.snapshot.paramMap.get('surveyId') ?? '';

    if (!this.surveyId || !Number.isInteger(Number(this.surveyId))) {
      this.errorMessage = '問卷 ID 格式錯誤';
      return;
    }

    this.loadSurvey(Number(this.surveyId));
  }

  // ==============================
  // 從後端取得問卷
  // ==============================

  loadSurvey(id: number): void {

    this.loading = true;
    this.errorMessage = '';

    this.quizService.getQuizById(id).subscribe({

      next: (response) => {

        this.loading = false;

        if (!response.success || !response.data) {
          this.errorMessage = response.message || '找不到此問卷';
          return;
        }

        // 將後端資料轉換成 HTML 使用的格式
        this.surveyData = this.convertSurvey(response.data);

        console.log('後端問卷資料：', response.data);
        console.log('轉換後的問卷資料：', this.surveyData);

      },

      error: (error) => {

        this.loading = false;

        console.error('取得問卷失敗：', error);

        this.errorMessage =
          error?.error?.message || '無法取得問卷，請確認後端服務是否正常';

      }

    });

  }

  // ==============================
  // 轉換後端問卷資料
  // ==============================

  convertSurvey(survey: QuizDetail): any {

    return {

      id: survey.id,

      // 問卷基本資料
      surveyTitle: survey.title,
      icon: this.convertIcon(survey.icon),
      suveryIntroduce: survey.description ?? '',
      startTime: survey.startDate,
      endTime: survey.endDate,
      answerTime: survey.answerTime,

      // 題目
      questions: (survey.questions ?? []).map(question => {

        const questionType =
          question.type === 'TEXT'
            ? 'text'
            : question.type === 'MULTIPLE'
              ? 'select'
              : 'radio';

        return {

          id: question.id,
          questionTitle: question.title,
          questionType,

          // 後端選項是物件陣列，轉成文字陣列
          options: (question.options ?? []).map(
            option => option.optionText
          )

        };

      })

    };

  }

  // ==============================
  // 將圖示代碼轉成 Emoji
  // ==============================

  convertIcon(icon: string | null | undefined): string {

    if (!icon) {
      return '📝';
    }

    // 已經是 Emoji 時，直接使用
    if (!/^[0-9a-f]+$/i.test(icon)) {
      return icon;
    }

    // 例如 1F4A1 轉成 💡
    const codePoint = Number.parseInt(icon, 16);

    if (!Number.isFinite(codePoint) || codePoint <= 0) {
      return '📝';
    }

    try {
      return String.fromCodePoint(codePoint);
    } catch {
      return '📝';
    }

  }

  // ==============================
  // 取得題目選項
  // ==============================

  get questionArray(): any[] {
    return this.surveyData?.questions ?? [];
  }

  getOptions(question: any): string[] {
    return question.options ?? [];
  }

  // ==============================
  // 返回我的問卷
  // ==============================

  back(): void {
    this.router.navigate(['/my-questionnaire']);
  }

  // ==============================
  // 編輯問卷
  // ==============================

  edit(): void {
    this.router.navigate([
      '/create-survey',
      this.surveyId
    ]);
  }

}
