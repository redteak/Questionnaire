import { environment } from '../../environments/environment';

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface QuizOption {
  id: number;
  optionNo: number;
  optionText: string;
}

export interface QuizQuestion {
  id: number;
  questionNo: number;
  title: string;
  type: 'SINGLE' | 'MULTIPLE' | 'TEXT';
  isRequired: boolean;
  options: QuizOption[];
}

export interface QuizDetail {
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
  questions: QuizQuestion[];
  surveyCreatorId: string;
}

export interface QuizSubmissionRequest {
  answers: {
    questionId: number;
    answerText: string | null;
    optionIds: number[];
  }[];
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class QuizService {
  private http = inject(HttpClient);

  // 請改成你目前 Spring Boot 實際使用的網址與埠號
  private readonly apiUrl = `${environment.apiUrl}/quiz`;

  getQuizById(id: number): Observable<ApiResponse<QuizDetail>> {
    return this.http.get<ApiResponse<QuizDetail>>(
      `${this.apiUrl}/detail/${id}`
    );
  }

  getAllQuizzes(): Observable<ApiResponse<QuizDetail[]>> {
    return this.http.get<ApiResponse<QuizDetail[]>>(
      `${this.apiUrl}/list`
    );
  }

  submitQuiz(
    quizId: number,
    request: QuizSubmissionRequest
  ): Observable<ApiResponse<number>> {
    return this.http.post<ApiResponse<number>>(
      `${this.apiUrl}/${quizId}/submit`,
      request
    );
  }


  getQuizResults(quizId: number): Observable<ApiResponse<QuizResult>> {
    return this.http.get<ApiResponse<QuizResult>>(
      `${this.apiUrl}/${quizId}/results`
    );
  }

  createQuiz(request: QuizRequest): Observable<ApiResponse<QuizDetail>> {
    return this.http.post<ApiResponse<QuizDetail>>(
      `${this.apiUrl}/create`,
      request
    );
  }

  updateQuiz(request: QuizRequest): Observable<ApiResponse<QuizDetail>> {
    return this.http.post<ApiResponse<QuizDetail>>(
      `${this.apiUrl}/update`,
      request
    );
  }


  // 刪除問卷
  deleteQuiz(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(
      `${this.apiUrl}/${id}`
    );
  }

  // 查詢目前登入者是否填寫過問卷
  hasAnswered(quizId: number) {
    return this.http.get<ApiResponse<boolean>>(
      `${this.apiUrl}/${quizId}/answered`
    );
  }

  // 取得目前登入者原本的回答
  getMyAnswers(quizId: number) {
    return this.http.get<ApiResponse<QuizSubmissionRequest>>(
      `${this.apiUrl}/${quizId}/my-answers`
    );
  }
}


export interface QuizResultOption {
  optionId: number;
  optionText: string;
  count: number;
  percentage: number;
}

export interface QuizQuestionResult {
  questionId: number;
  questionNo: number;
  title: string;
  type: 'radio' | 'checkbox' | 'text';
  answerCount: number;
  options: QuizResultOption[] | null;
  textAnswers: string[] | null;
}

export interface QuizResult {
  quizId: number;
  title: string;
  description: string;
  totalResponses: number;
  questions: QuizQuestionResult[];
}

// 建立或更新問卷時，傳給後端的資料格式
export interface QuizRequest {
  id?: number;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  isPublished: boolean;
  allowMultipleSubmissions: boolean;
  icon: string;
  answerTime: number;
  questions: QuizQuestionRequest[];
}

// 問卷題目
export interface QuizQuestionRequest {
  id?: number;
  questionNo: number;
  title: string;
  type: 'SINGLE' | 'MULTIPLE' | 'TEXT';
  isRequired: boolean;
  options: QuizOptionRequest[];
}

// 題目選項
export interface QuizOptionRequest {
  id?: number;
  optionNo: number;
  optionText: string;
}
