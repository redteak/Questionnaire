import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SurveyConfirmPageComponent } from './survey-confirm-page.component';

describe('SurveyConfirmPageComponent', () => {
  let component: SurveyConfirmPageComponent;
  let fixture: ComponentFixture<SurveyConfirmPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SurveyConfirmPageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SurveyConfirmPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
