import { Routes } from '@angular/router';
import { LoginPageComponent } from './login-page/login-page.component';
import { ErrorPageComponent } from './error-page/error-page.component';
import { AdminIndexPageComponent } from './admin-index-page/admin-index-page.component';
import { authGuard, adminGuard } from './auth.guard';
import { MyQuestionnaireComponentComponent } from './my-questionnaire-component/my-questionnaire-component.component';
import { UserAnswerPageComponent } from './user-answer-page/user-answer-page.component';
import { QuestionnaireListComponentComponent } from './questionnaire-list-component/questionnaire-list-component.component';
import { QuestionnaireResultComponentComponent } from './questionnaire-result-component/questionnaire-result-component.component';
import { SurveyConfirmPageComponent } from './survey-confirm-page/survey-confirm-page.component';
import { CreateQuestionnaireComponentComponent } from './create-questionnaire-component/create-questionnaire-component.component';
import { SurveyPreviewComponent } from './survey-preview/survey-preview.component';
import { ManagementComponent } from './management/management.component';


export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  { path: 'home', component: QuestionnaireListComponentComponent },
  { path: 'login', component: LoginPageComponent },
  { path: 'admin-index-page', component: AdminIndexPageComponent, canActivate: [authGuard] },
  { path: 'my-questionnaire', component: MyQuestionnaireComponentComponent, canActivate: [authGuard] },
  { path: 'user-answer-page/:surveyId', component: UserAnswerPageComponent, canActivate: [authGuard] },
  { path: 'questionnaire-result/:surveyId', component: QuestionnaireResultComponentComponent },
  { path: 'survey-confirm-page/:surveyId', component: SurveyConfirmPageComponent, canActivate: [authGuard] },
  { path: 'create-survey', component: CreateQuestionnaireComponentComponent, canActivate: [authGuard] },
  { path: 'create-survey/:surveyId', component: CreateQuestionnaireComponentComponent, canActivate: [authGuard] },
  { path: 'survey-preview/:surveyId', component: SurveyPreviewComponent, canActivate: [authGuard] },
  { path: 'management',component: ManagementComponent,canActivate: [authGuard, adminGuard]},
  { path: '**', component: ErrorPageComponent }
];
