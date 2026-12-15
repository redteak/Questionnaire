import { Component, inject, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { AccountService } from './../@services/account.service';
import { QuizService, QuizDetail } from './../@services/quiz.service';

@Component({
  selector: 'app-user-answer-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './user-answer-page.component.html',
  styleUrl: './user-answer-page.component.scss'
})
export class UserAnswerPageComponent implements OnInit {

  // 注入服務
  accountService = inject(AccountService);
  router = inject(Router);
  activaterouter = inject(ActivatedRoute);
  fb = inject(FormBuilder);
  quizService = inject(QuizService);

  // 問卷資料
  surveyId = '';
  surveyData: QuizDetail | undefined;
  surveyStatus = '';
  loading = false;

  // 填答狀態
  hasAnswered = false;
  isEditing = true;

  // 填答表單
  answerform = this.fb.group({
    questions: this.fb.array<FormGroup>([])
  });

  get questionArray(): FormArray<FormGroup> {
    return this.answerform.get('questions') as FormArray<FormGroup>;
  }

  // 初始化
  ngOnInit(): void {

    this.surveyId =
      this.activaterouter.snapshot.paramMap.get('surveyId') ?? '';

    const quizId = Number(this.surveyId);

    if (
      !this.surveyId ||
      !Number.isSafeInteger(quizId) ||
      quizId <= 0
    ) {
      alert('問卷 ID 無效，請從問卷列表重新進入');
      this.router.navigate(['/home']);
      return;
    }

    this.loading = true;

    this.quizService.getQuizById(quizId).subscribe({

      next: response => {

        if (!response.success || !response.data) {
          this.loading = false;
          alert(response.message || '讀取問卷失敗');
          this.router.navigate(['/home']);
          return;
        }

        const survey = response.data;

        this.surveyData = survey;
        this.surveyStatus = this.getSurveyStatus(survey);

        // 問卷狀態提示
        if (!survey.isPublished) {
          alert('此問卷尚未發布');
        } else if (this.surveyStatus !== '進行中') {
          alert(`此問卷目前${this.surveyStatus}，無法填寫`);
        }

        // 確認頁返回時，優先還原尚未提交的答案
        const pendingQuestions =
          (this.accountService.pendingAnswerData as any)?.questions ?? [];

        if (pendingQuestions.length > 0) {

          this.isEditing = true;

          const pendingMap = new Map<number, unknown>();

          for (const item of pendingQuestions) {
            pendingMap.set(Number(item.questionId), item.answer);
          }

          this.buildAnswerForm(survey.questions, pendingMap);

          // 仍然確認是否已經有填答紀錄，決定按鈕與提示
          if (!survey.allowMultipleSubmissions) {

            this.quizService.hasAnswered(quizId).subscribe({
              next: answerResponse => {
                this.hasAnswered =
                  answerResponse.success && answerResponse.data;

                this.loading = false;
              },
              error: error => {
                console.error('查詢填寫狀態失敗：', error);
                this.loading = false;
              }
            });

          } else {
            this.hasAnswered = false;
            this.loading = false;
          }

          return;
        }

        // 允許重複填寫：建立空白表單
        if (survey.allowMultipleSubmissions) {

          this.hasAnswered = false;
          this.isEditing = true;
          this.buildAnswerForm(survey.questions);
          this.loading = false;
          return;

        }

        // 不允許重複填寫：先查詢是否已經填過
        this.quizService.hasAnswered(quizId).subscribe({

          next: answerResponse => {

            this.hasAnswered =
              answerResponse.success && answerResponse.data;

            if (!this.hasAnswered) {

              // 尚未填寫，建立空白表單
              this.isEditing = true;
              this.buildAnswerForm(survey.questions);
              this.loading = false;
              return;

            }

            // 已填寫，進入查看模式
            this.isEditing = false;

            // 讀取資料庫中的舊答案
            this.quizService.getMyAnswers(quizId).subscribe({

              next: myAnswerResponse => {

                if (
                  !myAnswerResponse.success ||
                  !myAnswerResponse.data
                ) {
                  alert(
                    myAnswerResponse.message || '讀取原本答案失敗'
                  );
                  this.buildAnswerForm(survey.questions);
                  this.loading = false;
                  return;
                }

                const answerMap = this.convertAnswers(
                  survey,
                  myAnswerResponse.data.answers ?? []
                );

                this.buildAnswerForm(survey.questions, answerMap);
                this.loading = false;

              },

              error: error => {
                console.error('讀取原本答案失敗：', error);
                alert('無法讀取原本的填答紀錄');
                this.buildAnswerForm(survey.questions);
                this.loading = false;
              }

            });

          },

          error: error => {
            console.error('查詢填寫狀態失敗：', error);
            alert('無法確認問卷填寫狀態，請稍後再試');
            this.buildAnswerForm(survey.questions);
            this.loading = false;
          }

        });

      },

      error: error => {
        this.loading = false;
        console.error('讀取問卷失敗：', error);
        alert(error.error?.message || '無法連線至問卷服務');
      }

    });

  }

  // 將後端答案轉換成表單需要的格式
  private convertAnswers(
    survey: QuizDetail,
    answers: {
      questionId: number;
      answerText: string | null;
      optionIds: number[];
    }[]
  ): Map<number, unknown> {

    const answerMap = new Map<number, unknown>();

    for (const item of answers) {

      const questionId = Number(item.questionId);

      const question = survey.questions.find(
        q => Number(q.id) === questionId
      );

      if (!question) {
        continue;
      }

      // 統一轉成大寫，兼容後端的 radio、text 與 SINGLE、TEXT
      const type = String(question.type).toUpperCase();

      // 文字題：直接使用後端回傳的文字答案
      if (type === 'TEXT') {

        answerMap.set(
          questionId,
          item.answerText ?? ''
        );

      }

      // 複選題：存放所有選取的選項 ID
      else if (
        type === 'MULTIPLE' ||
        type === 'CHECKBOX'
      ) {

        answerMap.set(
          questionId,
          (item.optionIds ?? []).map(Number)
        );

      }

      // 單選題：存放第一個選取的選項 ID
      else if (
        type === 'SINGLE' ||
        type === 'RADIO'
      ) {

        const selectedOptionId = item.optionIds?.[0];

        answerMap.set(
          questionId,
          selectedOptionId !== undefined
            ? Number(selectedOptionId)
            : ''
        );

      }

    }

    return answerMap;
  }

  // 建立表單並還原答案
  buildAnswerForm(
    questions: QuizDetail['questions'],
    answerMap: Map<number, unknown> = new Map()
  ): void {

    const answerQuestions = this.fb.array<FormGroup>(
      questions.map(question => {

        const savedAnswer = answerMap.get(Number(question.id));
        const type = String(question.type).toUpperCase();

        let defaultAnswer: unknown;

        if (savedAnswer !== undefined) {
          defaultAnswer = savedAnswer;
        } else if (type === 'MULTIPLE' || type === 'CHECKBOX') {
          defaultAnswer = [];
        } else {
          defaultAnswer = '';
        }

        return this.fb.group({
          questionId: [question.id],
          questionTitle: [question.title],
          questionType: [question.type],
          required: [question.isRequired],
          options: [question.options ?? []],
          answer: [
            defaultAnswer,
            question.isRequired ? Validators.required : []
          ]
        });

      })
    );

    this.answerform.setControl('questions', answerQuestions);
  }

  // 問卷狀態
  getSurveyStatus(survey: QuizDetail): string {

    const now = new Date();
    const start = new Date(survey.startDate);
    const end = new Date(survey.endDate);

    if (now < start) {
      return '尚未開始';
    }

    if (now > end) {
      return '已結束';
    }

    return '進行中';
  }

  // 開啟編輯模式
  enableEditing(): void {
    this.isEditing = true;
  }

  // 提交前確認
  submitCheck(): void {

    if (
      !this.surveyData?.isPublished ||
      this.surveyStatus !== '進行中'
    ) {
      alert('目前無法填寫此問卷');
      return;
    }

    if (this.answerform.invalid) {
      this.answerform.markAllAsTouched();
      alert('尚未作答完成');
      return;
    }

    if (!confirm('確認作答完成嗎？')) {
      return;
    }

    // 暫存答案並進入原本的確認頁
    this.accountService.pendingAnswerData =
      this.answerform.getRawValue();

    this.router.navigate(
      ['/survey-confirm-page', this.surveyId],
      { queryParams: { mode: 'answer' } }
    );
  }

  // 顯示問卷圖示
  displayIcon(icon: string | null | undefined): string {

    const icons: Record<string, string> = {
      '1F4BC': '💼',
      '1F4DD': '📝',
      '1F4CB': '📋',
      '1F4A1': '💡',
      '2764 FE0F': '❤️',
      '1F3AF': '🎯'
    };

    return icons[icon ?? ''] ?? '📝';
  }

  // 判斷答案是否為陣列
  isAnswerArray(answer: unknown): answer is number[] {
    return Array.isArray(answer);
  }
  // 依選項 ID 取得選項文字
  getOptionText(question: FormGroup, optionId: unknown): string {

    if (
      optionId === null ||
      optionId === undefined ||
      optionId === ''
    ) {
      return '';
    }

    const options = question.get('options')?.value ?? [];
    const targetId = Number(optionId);

    const option = options.find(
      (item: { id: number; optionText: string }) =>
        Number(item.id) === targetId
    );

    return option ? option.optionText : '';
  }

  // 判斷某個選項是否已經被選取
  isOptionSelected(
    answer: unknown,
    optionId: number
  ): boolean {

    return Array.isArray(answer) &&
      answer.some(id => Number(id) === Number(optionId));
  }
  // 切換複選題選項
  toggleOption(
    questionIndex: number,
    optionId: number,
    event: Event
  ): void {

    const control = this.questionArray
      .at(questionIndex)
      .get('answer');

    if (!control) {
      return;
    }

    const checked = (event.target as HTMLInputElement).checked;

    const selectedIds: number[] = Array.isArray(control.value)
      ? control.value.map(Number)
      : [];

    const id = Number(optionId);
    const index = selectedIds.indexOf(id);

    if (checked && index === -1) {
      selectedIds.push(id);
    } else if (!checked && index !== -1) {
      selectedIds.splice(index, 1);
    }

    control.setValue(selectedIds);
    control.markAsDirty();
    control.markAsTouched();
    control.updateValueAndValidity();
  }

}
