import { Component, inject, OnInit } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import {
  Router,
  RouterLink,
  ActivatedRoute
} from '@angular/router';

import { AccountService } from '../@services/account.service';
import {
  QuizService,
  QuizDetail,
  QuizRequest
} from '../@services/quiz.service';

@Component({
  selector: 'app-create-questionnaire-component',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './create-questionnaire-component.component.html',
  styleUrl: './create-questionnaire-component.component.scss'
})
export class CreateQuestionnaireComponentComponent implements OnInit {

  fb = inject(FormBuilder);
  accountService = inject(AccountService);
  quizService = inject(QuizService);
  router = inject(Router);
  activaterouter = inject(ActivatedRoute);

  // 編輯模式的問卷 ID
  surveyId = '';

  // 複製模式的原問卷 ID
  copyId = '';

  // 載入資料狀態
  loading = false;

  // 前往確認頁面的狀態
  saving = false;

  errorMessage = '';

  // 今天的日期，格式為 YYYY-MM-DD
  today = this.formatDate(new Date());

  // 結束日期最早可選的日期
  minEndDate = this.getNextDate(this.today);

  // 每一題原本的選項 ID
  optionIdsByQuestion: (number | null)[][] = [];

  surveyForm = this.fb.group({
    surveyTitle: ['', Validators.required],
    icon: ['1F4BC', Validators.required],
    suveryIntroduce: [''],
    startDate: [this.today, Validators.required],
    endDate: ['', Validators.required],
    answerTime: [3, Validators.required],
    isPublished: [true],
    questions: this.fb.array<FormGroup>([])
  });

  // 將日期轉成 YYYY-MM-DD，使用本地時間避免時區問題
  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  // 取得指定日期的隔天
  getNextDate(dateString: string): string {
    if (!dateString) {
      return this.today;
    }

    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    date.setDate(date.getDate() + 1);

    return this.formatDate(date);
  }

  ngOnInit(): void {
    this.surveyId =
      this.activaterouter.snapshot.paramMap.get('surveyId') ?? '';

    this.copyId =
      this.activaterouter.snapshot.queryParamMap.get('copyId') ?? '';

    // 優先還原從確認頁返回的暫存資料
    const navigationState =
      this.router.getCurrentNavigation()?.extras.state ?? history.state;

    const draft = navigationState?.['quizRequest'] as
      QuizRequest | undefined;

    if (draft) {
      this.restoreDraft(draft);
      return;
    }

    // 沒有暫存資料，才從後端讀取原問卷
    const targetId = this.surveyId || this.copyId;

    if (targetId) {
      this.loadSurvey(Number(targetId));
    }
  }
  // 還原從確認頁返回的問卷資料
  restoreDraft(request: QuizRequest): void {
    this.surveyForm.patchValue({
      surveyTitle: request.title ?? '',
      icon: request.icon || '1F4BC',
      suveryIntroduce: request.description ?? '',
      startDate: request.startDate ?? this.today,
      endDate: request.endDate ?? '',
      answerTime: request.answerTime ?? 3,
      isPublished: request.isPublished ?? false
    });

    // 還原結束日期限制
    this.updateEndDateMin();

    const questions = this.fb.array<FormGroup>([]);

    this.optionIdsByQuestion = [];

    for (const question of request.questions ?? []) {
      const type =
        question.type === 'TEXT' ? 'text' :
          question.type === 'MULTIPLE' ? 'select' :
            'radio';

      const options = this.fb.array(
        (question.options ?? []).map(option =>
          this.fb.control(
            option.optionText ?? '',
            Validators.required
          )
        )
      );

      // 文字題不需要選項
      if (type === 'text') {
        options.clear();
      }

      questions.push(
        this.fb.group({
          id: [question.id ?? null],
          questionTitle: [question.title ?? '', Validators.required],
          questionType: [type, Validators.required],
          required: [question.isRequired ?? false],
          options
        })
      );

      // 還原選項 ID，避免編輯時遺失原本的選項關聯
      this.optionIdsByQuestion.push(
        type === 'text'
          ? []
          : (question.options ?? []).map(option => option.id ?? null)
      );
    }

    this.surveyForm.setControl('questions', questions);
  }
  // 從後端載入問卷
  loadSurvey(id: number): void {
    if (!Number.isInteger(id) || id <= 0) {
      this.errorMessage = '問卷 ID 格式錯誤';
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.quizService.getQuizById(id).subscribe({
      next: (response) => {
        if (!response.success || !response.data) {
          this.errorMessage = response.message || '取得問卷失敗';
          this.loading = false;
          return;
        }

        const survey = response.data;

        // 複製模式不保留原問卷 ID
        this.fillSurveyForm(survey, !this.copyId);

        // 複製模式：標題加上複製字樣
        if (this.copyId) {
          this.surveyForm.patchValue({
            surveyTitle: `${survey.title} - 複製`
          });
        }

        this.loading = false;
      },

      error: (error) => {
        console.error('取得問卷失敗：', error);
        this.errorMessage = '無法取得問卷，請確認後端服務是否正常';
        this.loading = false;
      }
    });
  }

  // 將後端資料轉換成前端表單
  fillSurveyForm(survey: QuizDetail, keepIds: boolean): void {
    this.surveyForm.patchValue({
      surveyTitle: survey.title,
      icon: survey.icon || '1F4BC',
      suveryIntroduce: survey.description || '',
      startDate: survey.startDate,
      endDate: survey.endDate,
      answerTime: survey.answerTime,
      isPublished: survey.isPublished ?? false
    });

    const questions = this.fb.array<FormGroup>([]);

    this.optionIdsByQuestion = [];

    for (const question of survey.questions ?? []) {
      const type =
        question.type === 'TEXT' ? 'text' :
          question.type === 'MULTIPLE' ? 'select' :
            'radio';

      const options = this.fb.array(
        (question.options ?? []).map(option =>
          this.fb.control(
            option.optionText,
            Validators.required
          )
        )
      );

      // 文字題不需要選項
      if (type === 'text') {
        options.clear();
      }

      questions.push(
        this.fb.group({
          id: [keepIds ? question.id : null],
          questionTitle: [question.title, Validators.required],
          questionType: [type, Validators.required],
          required: [question.isRequired ?? false],
          options
        })
      );

      this.optionIdsByQuestion.push(
        type === 'text'
          ? []
          : (question.options ?? []).map(option =>
            keepIds ? option.id : null
          )
      );
    }

    this.surveyForm.setControl('questions', questions);
  }

  get questionArray(): FormArray {
    return this.surveyForm.get('questions') as FormArray;
  }

  createQuestion(): FormGroup {
    return this.fb.group({
      id: [null],
      questionTitle: ['', Validators.required],
      questionType: ['radio', Validators.required],
      required: [false],
      options: this.fb.array([
        this.fb.control('', Validators.required),
        this.fb.control('', Validators.required)
      ])
    });
  }

  addQuestion(index?: number): void {
    const newQuestion = this.createQuestion();

    if (index === undefined) {
      this.questionArray.push(newQuestion);
      this.optionIdsByQuestion.push([null, null]);
      return;
    }

    this.questionArray.insert(index + 1, newQuestion);
    this.optionIdsByQuestion.splice(index + 1, 0, [null, null]);
  }

  deleteQuestion(index: number): void {
    if (confirm('確定要刪除嗎？')) {
      this.questionArray.removeAt(index);
      this.optionIdsByQuestion.splice(index, 1);
    }
  }

  getOptions(questionIndex: number): FormArray {
    return this.questionArray
      .at(questionIndex)
      .get('options') as FormArray;
  }

  addOption(questionIndex: number): void {
    this.getOptions(questionIndex).push(
      this.fb.control('', Validators.required)
    );

    this.optionIdsByQuestion[questionIndex].push(null);
  }

  deleteOption(
    questionIndex: number,
    optionIndex: number
  ): void {
    this.getOptions(questionIndex).removeAt(optionIndex);
    this.optionIdsByQuestion[questionIndex].splice(optionIndex, 1);
  }

  changeQuestionType(questionIndex: number): void {
    const question = this.questionArray.at(questionIndex);
    const questionType = question.get('questionType')?.value;
    const options = this.getOptions(questionIndex);

    if (questionType === 'text') {
      options.clear();
      this.optionIdsByQuestion[questionIndex] = [];
    } else if (options.length === 0) {
      this.addOption(questionIndex);
      this.addOption(questionIndex);
    }
  }

  updateEndDateMin(): void {
    const startDate =
      this.surveyForm.get('startDate')?.value || '';

    // 結束日期必須晚於開始日期
    this.minEndDate = startDate
      ? this.getNextDate(startDate)
      : this.today;
  }

  // 整理資料並前往確認頁面
  // 此階段不呼叫新增或修改 API
  submit(): void {
    if (this.saving || this.loading) {
      return;
    }

    if (this.surveyForm.invalid) {
      this.surveyForm.markAllAsTouched();
      alert('請確認所有必填欄位都已填寫');
      return;
    }

    const formData = this.surveyForm.getRawValue();

    const startDate = formData.startDate ?? '';
    const endDate = formData.endDate ?? '';

    // 開始日期不可早於今天
    if (startDate < this.today) {
      alert('開始日期不可早於今天');
      return;
    }

    // 結束日期不可早於今天
    if (endDate < this.today) {
      alert('結束日期不可早於今天');
      return;
    }

    // 開始日期必須早於結束日期
    if (startDate >= endDate) {
      alert('開始日期必須早於結束日期，且兩個日期不可相同');
      return;
    }

    // 將表單資料轉換成後端 QuizRequest
    const request: QuizRequest = {
      title: formData.surveyTitle?.trim() ?? '',
      description: formData.suveryIntroduce?.trim() ?? '',
      startDate,
      endDate,
      // 讀取使用者選擇的發布狀態
      isPublished: formData.isPublished === true,
      allowMultipleSubmissions: false,
      icon: formData.icon ?? '1F4BC',
      answerTime: Number(formData.answerTime),

      questions: this.questionArray.controls.map((question, index) => {
        const questionType = question.get('questionType')?.value;

        const type =
          questionType === 'text' ? 'TEXT' :
            questionType === 'select' ? 'MULTIPLE' :
              'SINGLE';

        const options = this.getOptions(index);

        return {
          // 只有編輯原問卷時才保留題目 ID
          ...(
            this.surveyId && question.get('id')?.value
              ? { id: question.get('id')?.value }
              : {}
          ),

          questionNo: index + 1,
          title: question.get('questionTitle')?.value?.trim() ?? '',
          type,
          isRequired: question.get('required')?.value === true,

          options: type === 'TEXT'
            ? []
            : options.controls.map((option, optionIndex) => ({
              // 只有編輯原問卷時才保留選項 ID
              ...(
                this.surveyId &&
                  this.optionIdsByQuestion[index]?.[optionIndex] != null
                  ? {
                    id: this.optionIdsByQuestion[index][optionIndex]!
                  }
                  : {}
              ),

              optionNo: optionIndex + 1,
              optionText: String(option.value ?? '').trim()
            }))
        };
      })
    };

    // 編輯模式保留原本問卷 ID
    if (this.surveyId) {
      request.id = Number(this.surveyId);
    }

    // 判斷目前操作模式
    const mode = this.surveyId
      ? 'edit'
      : this.copyId
        ? 'copy'
        : 'create';

    // 新增、編輯、複製都先進確認頁
    // 不在這裡呼叫 createQuiz() 或 updateQuiz()
    this.saving = true;

    this.router.navigate(
      ['/survey-confirm-page', this.surveyId || this.copyId || 'new'],
      {
        queryParams: { mode },

        // 暫存完整問卷資料，交給確認頁最後送出
        state: {
          quizRequest: request,
          returnSurveyId: this.surveyId || this.copyId
        }
      }
    ).then((navigated) => {
      this.saving = false;

      if (!navigated) {
        alert('無法前往問卷確認頁面');
      }
    }).catch((error) => {
      this.saving = false;
      console.error('前往確認頁面失敗：', error);
      alert('無法開啟問卷確認頁面');
    });
  }
}
