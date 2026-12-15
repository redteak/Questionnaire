import { ComponentFixture, TestBed } from '@angular/core/testing';

import { QuestionnaireResultComponentComponent } from './questionnaire-result-component.component';

describe('QuestionnaireResultComponentComponent', () => {
  let component: QuestionnaireResultComponentComponent;
  let fixture: ComponentFixture<QuestionnaireResultComponentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QuestionnaireResultComponentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(QuestionnaireResultComponentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
