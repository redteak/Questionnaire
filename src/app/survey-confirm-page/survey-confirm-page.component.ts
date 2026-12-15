import { Component, inject, OnInit } from '@angular/core';
import { AccountService } from '../@services/account.service';
import { ActivatedRoute, Router } from '@angular/router';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import {
  QuizService,
  QuizRequest
} from '../@services/quiz.service';

@Component({
  selector: 'app-survey-confirm-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './survey-confirm-page.component.html',
  styleUrl: './survey-confirm-page.component.scss'
})
export class SurveyConfirmPageComponent implements OnInit {

  accountService = inject(AccountService);
  router = inject(Router);
  activaterouter = inject(ActivatedRoute);
  fb = inject(FormBuilder);
  quizService = inject(QuizService);

  surveyId = '';

  mode: 'create' | 'edit' | 'copy' | 'answer' = 'create';

  surveyData: any;

  loading = false;
  submitting = false;

  // 從建立頁面傳來的暫存問卷資料
  private pendingQuizRequest: QuizRequest | null = null;

  // 編輯或複製時，用於返回原本的問卷
  private returnSurveyId = '';

  // 統一提供給頁首使用
  surveyTitle = '';
  surveyIcon = '';
  surveyIntroduce = '';
  startDate = '';
  endDate = '';

  answerform = this.fb.group({
    questions: this.fb.array<FormGroup>([])
  });

  get questionArray(): FormArray<FormGroup> {
    return this.answerform.get('questions') as FormArray<FormGroup>;
  }

  ngOnInit(): void {
    this.surveyId =
      this.activaterouter.snapshot.paramMap.get('surveyId') ?? '';

    const queryMode =
      this.activaterouter.snapshot.queryParamMap.get('mode');

    if (
      queryMode === 'answer' ||
      queryMode === 'edit' ||
      queryMode === 'copy'
    ) {
      this.mode = queryMode;
    } else {
      this.mode = 'create';
    }

    // 取得建立頁面透過 Router state 傳遞的資料
    const navigationState =
      this.router.getCurrentNavigation()?.extras.state ?? history.state;

    this.pendingQuizRequest =
      navigationState?.['quizRequest'] ?? null;

    this.returnSurveyId =
      navigationState?.['returnSurveyId'] ?? '';

    if (this.mode === 'answer') {
      this.loadAnswerConfirmation();
    } else {
      this.loadCreateConfirmation();
    }
  }

  // 載入新增、複製或編輯的確認資料
  private loadCreateConfirmation(): void {
    // 新增及編輯資料應由建立頁面傳入
    if (!this.pendingQuizRequest) {
      alert('找不到暫存的問卷資料，請重新填寫');

      if (this.mode === 'edit' && this.surveyId !== 'new') {
        this.router.navigate(['/create-survey', this.surveyId]);
      } else if (this.mode === 'copy' && this.returnSurveyId) {
        this.router.navigate(
          ['/create-survey'],
          {
            queryParams: { copyId: this.returnSurveyId }
          }
        );
      } else {
        this.router.navigate(['/create-survey']);
      }

      return;
    }

    const request = this.pendingQuizRequest;

    // 將暫存資料提供給確認頁面顯示
    this.surveyData = request;

    this.setHeader(
      request.title,
      request.icon,
      request.description,
      request.startDate,
      request.endDate
    );
  }

  // 載入填寫問卷的確認資料
  private loadAnswerConfirmation(): void {
    const quizId = Number(this.surveyId);
    const pendingAnswer = this.accountService.pendingAnswerData;

    if (!Number.isSafeInteger(quizId) || quizId <= 0) {
      alert('問卷 ID 無效');
      this.router.navigate(['/home']);
      return;
    }

    if (!pendingAnswer?.questions) {
      alert('找不到暫存的回答資料，請重新填寫');
      this.router.navigate(['/user-answer-page', this.surveyId]);
      return;
    }

    this.loading = true;

    this.quizService.getQuizById(quizId).subscribe({
      next: response => {
        this.loading = false;

        if (!response.success || !response.data) {
          alert(response.message || '讀取問卷失敗');
          this.router.navigate(['/home']);
          return;
        }

        const quiz = response.data;

        this.surveyData = quiz;

        this.setHeader(
          quiz.title,
          quiz.icon,
          quiz.description,
          quiz.startDate,
          quiz.endDate
        );

        const pendingQuestions =
          pendingAnswer.questions as any[];

        // 以 questionId 對應題目，不依賴題目陣列順序
        const answerQuestions = this.fb.array<FormGroup>(
          quiz.questions.map(question => {
            const pending = pendingQuestions.find(
              item => Number(item.questionId) === question.id
            );

            return this.fb.group({
              questionId: [question.id],
              questionTitle: [question.title],

              // 保留後端原始題型
              questionType: [question.type],

              required: [question.isRequired],
              options: [question.options ?? []],

              // 從填寫頁還原原本的答案
              answer: [
                pending?.answer ??
                (question.type === 'MULTIPLE' ? [] : '')
              ]
            });
          })
        );

        this.answerform.setControl('questions', answerQuestions);
      },

      error: error => {
        this.loading = false;

        console.error('讀取問卷失敗：', error);

        alert(
          error.error?.message ||
          '無法連線至問卷服務'
        );
      }
    });
  }

  private setHeader(
    title: string,
    icon: string,
    introduce: string,
    start: string,
    end: string
  ): void {
    this.surveyTitle = title ?? '';
    this.surveyIcon = icon ?? '';
    this.surveyIntroduce = introduce ?? '';
    this.startDate = start ?? '';
    this.endDate = end ?? '';
  }

  getAnswerDisplay(question: any): string {
    const answer = question.answer;
    const questionType = String(question.questionType).toUpperCase();

    // 沒有作答
    if (
      answer === null ||
      answer === undefined ||
      answer === '' ||
      (Array.isArray(answer) && answer.length === 0)
    ) {
      return '未作答';
    }

    // 文字題
    if (questionType === 'TEXT') {
      return String(answer);
    }

    const options = question.options ?? [];

    // 複選題：逐一尋找選項文字
    if (questionType === 'MULTIPLE') {
      if (!Array.isArray(answer)) {
        return '答案格式錯誤';
      }

      const selectedOptions = answer.map((id: number) =>
        options.find(
          (item: any) => Number(item.id) === Number(id)
        )
      );

      if (selectedOptions.some((option: any) => !option)) {
        return '選項資料不存在';
      }

      return selectedOptions
        .map((option: any) => option.optionText)
        .join('、');
    }

    // 單選題
    const option = options.find(
      (item: any) => Number(item.id) === Number(answer)
    );

    return option
      ? option.optionText
      : '選項資料不存在';
  }

  // 確認送出
  submit(): void {
    if (this.submitting || this.loading) {
      return;
    }

    if (this.mode === 'answer') {
      this.submitAnswer();
      return;
    }

    this.createSurvey();
  }

  // 最後確認後，才真正新增或修改資料庫
  createSurvey(): void {
    if (this.submitting) {
      return;
    }

    if (!this.pendingQuizRequest) {
      alert('找不到暫存的問卷資料，請返回重新填寫');
      return;
    }

    const request = this.pendingQuizRequest;

    this.submitting = true;

    // 編輯模式更新原問卷
    // 新增與複製模式建立新問卷
    const request$ = this.mode === 'edit'
      ? this.quizService.updateQuiz(request)
      : this.quizService.createQuiz(request);

    request$.subscribe({
      next: response => {
        this.submitting = false;

        if (!response.success || !response.data) {
          alert(response.message || '儲存問卷失敗');
          return;
        }

        // 成功後才清除暫存資料
        this.pendingQuizRequest = null;

        if (this.mode === 'edit') {
          alert('問卷修改成功');
        } else if (this.mode === 'copy') {
          alert('問卷複製成功');
        } else {
          alert('問卷建立成功');
        }

        // 儲存成功後返回我的問卷
        this.router.navigate(['/my-questionnaire']);
      },

      error: error => {
        this.submitting = false;

        console.error('儲存問卷失敗：', error);

        alert(
          error?.error?.message ||
          '儲存問卷失敗，請確認後端服務與資料格式'
        );
      }
    });
  }

  // 提交問卷回答
  submitAnswer(): void {
    if (this.submitting || this.loading) {
      return;
    }

    const quizId = Number(this.surveyId);
    const questions = this.questionArray.getRawValue() as any[];

    const answers = questions.map(question => {
      const questionType = String(question.questionType).toUpperCase();
      const value = question.answer;

      // 文字題
      if (questionType === 'TEXT') {
        const answerText = String(value ?? '');

        return {
          questionId: Number(question.questionId),
          answerText: answerText.trim() || null,
          optionIds: []
        };
      }

      // 複選題
      if (questionType === 'MULTIPLE') {
        const optionIds = Array.isArray(value)
          ? value.map((id: number | string) => Number(id))
          : [];

        return {
          questionId: Number(question.questionId),
          answerText: null,
          optionIds
        };
      }

      // 單選題
      return {
        questionId: Number(question.questionId),
        answerText: null,
        optionIds:
          value !== '' && value !== null && value !== undefined
            ? [Number(value)]
            : []
      };
    });

    this.submitting = true;

    this.quizService.submitQuiz(quizId, { answers }).subscribe({
      next: response => {
        this.submitting = false;

        if (!response.success) {
          alert(response.message || '提交問卷失敗');
          return;
        }

        this.accountService.pendingAnswerData = null;

        alert('回答已送出！');

        this.router.navigate(['/home']);
      },

      error: error => {
        this.submitting = false;

        console.error('提交問卷失敗：', error);

        alert(
          error.error?.message ||
          '提交失敗，請確認登入狀態與問卷狀態'
        );
      }
    });
  }

  // 返回上一個編輯頁面
  // 返回修改，並把目前的問卷資料帶回建立頁
  back(): void {
    if (this.mode === 'answer') {
      this.router.navigate([
        '/user-answer-page',
        this.surveyId
      ]);
      return;
    }

    const state = {
      quizRequest: this.pendingQuizRequest,
      returnSurveyId: this.returnSurveyId
    };

    // 編輯模式：返回原問卷的編輯頁
    if (this.mode === 'edit') {
      this.router.navigate(
        ['/create-survey', this.surveyId],
        { state }
      );
      return;
    }

    // 複製模式：返回複製問卷的編輯頁
    if (this.mode === 'copy') {
      this.router.navigate(
        ['/create-survey'],
        {
          queryParams: {
            copyId: this.returnSurveyId
          },
          state
        }
      );
      return;
    }

    // 新增模式：不要把 new 當成問卷 ID
    this.router.navigate(
      ['/create-survey'],
      { state }
    );
  }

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
}
