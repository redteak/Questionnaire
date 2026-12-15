import {
  Component,
  ElementRef,
  ChangeDetectorRef,
  inject,
  OnInit,
  OnDestroy,
  ViewChild
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  Chart,
  registerables
} from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import {
  QuizService,
  QuizResult
} from '../@services/quiz.service';

// 註冊 Chart.js 及資料標籤外掛
Chart.register(...registerables, ChartDataLabels);

@Component({
  selector: 'app-questionnaire-result-component',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './questionnaire-result-component.component.html',
  styleUrl: './questionnaire-result-component.component.scss'
})
export class QuestionnaireResultComponentComponent implements OnInit, OnDestroy {
  // 注入路由及問卷 API 服務
  private readonly activaterouter = inject(ActivatedRoute);
  private readonly quizService = inject(QuizService);
  private readonly cdr = inject(ChangeDetectorRef);
  // Chart.js 使用的 Canvas 元素
  @ViewChild('chartCanvas')
  chartCanvas!: ElementRef<HTMLCanvasElement>;

  // 目前建立的圖表
  chart?: Chart;

  // 預設使用圓餅圖，也可以切換成長條圖
  chartType: 'pie' | 'bar' = 'pie';

  // 問卷 ID 與後端回傳的統計資料
  surveyId = '';
  surveyData: QuizResult | null = null;

  // 載入狀態與錯誤訊息
  loading = false;
  errorMessage = '';

  // 目前選擇的題目索引及其統計資料
  selectedQuestionIndex = 0;
  selectedQuestionStatistics: any[] = [];

  // 取得目前選擇的題目
  get selectedQuestion() {
    return this.surveyData?.questions?.[this.selectedQuestionIndex];
  }

  // 取得整份問卷的總回答人數
  get totalAnswers(): number {
    return this.surveyData?.totalResponses ?? 0;
  }

  // 初始化：從網址取得問卷 ID，再向後端讀取統計結果
  ngOnInit(): void {
    this.surveyId = this.activaterouter.snapshot.paramMap.get('surveyId') ?? '';
    const quizId = Number(this.surveyId);

    // 確認問卷 ID 是有效的正整數
    if (!Number.isSafeInteger(quizId) || quizId <= 0) {
      this.errorMessage = '問卷 ID 無效';
      return;
    }

    this.loading = true;

    this.quizService.getQuizResults(quizId).subscribe({
      next: response => {
        this.loading = false;

        // 處理後端回傳的失敗結果
        if (!response.success || !response.data) {
          this.errorMessage = response.message || '讀取問卷結果失敗';
          return;
        }

        // 儲存資料庫回傳的統計結果
        this.surveyData = response.data;
        this.selectedQuestionIndex = 0;

        // 初始化第一題的統計資料
        this.changeQuestion();
      },
      error: error => {
        this.loading = false;
        this.errorMessage =
          error.error?.message || '讀取問卷回答狀況失敗，請稍後再試';
        console.error('讀取問卷結果失敗：', error);
      }
    });
  }

  // 切換題目時，更新統計資料並建立圖表
  changeQuestion(): void {
    this.selectedQuestionStatistics =
      this.getQuestionStatistics(this.selectedQuestionIndex);

    // 先讓 Angular 更新畫面，建立或移除 Canvas
    this.cdr.detectChanges();

    // 確認畫面更新後，再建立圖表
    this.createChart();
  }

  // 取得選項題的統計資料
  // 後端已計算好選項人數與百分比，前端直接使用
  getQuestionStatistics(questionIndex: number): any[] {
    const question = this.surveyData?.questions?.[questionIndex];

    if (!question || question.type === 'text') {
      return [];
    }

    return (question.options ?? []).map(option => ({
      option: option.optionText,
      count: option.count,
      percentage: option.percentage
    }));
  }

  // 取得簡答題的所有文字回答
  getTextAnswers(questionIndex: number): string[] {
    const question = this.surveyData?.questions?.[questionIndex];

    return question?.type === 'text'
      ? question.textAnswers ?? []
      : [];
  }

  // 取得某一題實際回答的人數
  getQuestionAnswerCount(questionIndex: number): number {
    return this.surveyData?.questions?.[questionIndex]?.answerCount ?? 0;
  }

  // 建立或更新圖表
  createChart(): void {
    // 切換題目或圖表類型前，先銷毀舊圖表
    if (this.chart) {
      this.chart.destroy();
      this.chart = undefined;
    }

    // Canvas 尚未建立、目前是簡答題或沒有選項時，不建立圖表
    if (
      !this.chartCanvas ||
      this.selectedQuestion?.type === 'text' ||
      this.selectedQuestionStatistics.length === 0
    ) {
      return;
    }

    // 依照使用者選擇建立圓餅圖或長條圖
    if (this.chartType === 'pie') {
      this.createPieChart();
    } else {
      this.createBarChart();
    }
  }

  // 建立圓餅圖
  createPieChart(): void {
    // 圓餅圖不顯示 0% 的選項
    const statistics = this.selectedQuestionStatistics.filter(
      item => item.percentage > 0
    );

    // 所有選項都是 0% 時，不建立圖表
    if (statistics.length === 0) {
      return;
    }

    const labels = statistics.map(item => item.option);
    const data = statistics.map(item => item.count);

    // 圖表選項顏色，循環使用
    const colors = [
      '#E63946',
      '#457B9D',
      '#F4A261',
      '#2A9D8F',
      '#9B5DE5'
    ];

    this.chart = new Chart(this.chartCanvas.nativeElement, {
      type: 'pie',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: statistics.map(
            (_, index) => colors[index % colors.length]
          ),
          borderColor: '#ffffff',
          borderWidth: 3,
          hoverOffset: 25
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          // 圖例放在圖表下方
          legend: {
            position: 'bottom',
            labels: {
              padding: 15,
              font: { size: 14 }
            }
          },
          // 滑鼠移到圓餅區塊時顯示人數與比例
          tooltip: {
            enabled: true,
            callbacks: {
              label: context => {
                const item = statistics[context.dataIndex];
                return [
                  `選項：${item.option}`,
                  `人數：${item.count} 人`,
                  `比例：${item.percentage}%`
                ];
              }
            }
          },
          // 在圓餅區塊上顯示百分比
          datalabels: {
            color: '#ffffff',
            font: {
              size: 15,
              weight: 'bold'
            },
            formatter: (_value, context) => {
              const item = statistics[context.dataIndex];
              return `${item.percentage}%`;
            }
          }
        },
        // 滑鼠移到圖表區塊時切換游標
        onHover: (event, elements) => {
          const canvas = event.native?.target as HTMLCanvasElement | undefined;
          if (canvas) {
            canvas.style.cursor = elements.length > 0 ? 'pointer' : 'default';
          }
        }
      }
    });
  }

  // 建立長條圖
  createBarChart(): void {
    const statistics = this.selectedQuestionStatistics;
    const labels = statistics.map(item => item.option);
    const data = statistics.map(item => item.count);

    // 圖表選項顏色，循環使用
    const colors = [
      '#E63946',
      '#457B9D',
      '#F4A261',
      '#2A9D8F',
      '#9B5DE5'
    ];

    this.chart = new Chart(this.chartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: '回答人數',
          data,
          backgroundColor: statistics.map(
            (_, index) => colors[index % colors.length]
          ),
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          // Y 軸顯示回答人數，刻度使用整數
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1 },
            title: {
              display: true,
              text: '回答人數'
            }
          },
          // X 軸顯示選項文字
          x: {
            title: {
              display: true,
              text: '選項'
            }
          }
        },
        plugins: {
          // 長條圖不需要圖例
          legend: { display: false },
          // 滑鼠移到長條時顯示人數與比例
          tooltip: {
            callbacks: {
              label: context => {
                const item = statistics[context.dataIndex];
                return [
                  `人數：${item.count} 人`,
                  `比例：${item.percentage}%`
                ];
              }
            }
          },
          // 在長條上方顯示回答人數
          datalabels: {
            anchor: 'end',
            align: 'top',
            color: '#333',
            font: {
              size: 14,
              weight: 'bold'
            },
            formatter: value => `${value} 人`
          }
        }
      }
    });
  }

  // 切換圓餅圖與長條圖
  changeChartType(type: 'pie' | 'bar'): void {
    this.chartType = type;
    this.createChart();
  }

  // 離開頁面時銷毀圖表，避免圖表重複佔用資源
  ngOnDestroy(): void {
    this.chart?.destroy();
    this.chart = undefined;
  }
}
