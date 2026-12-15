import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UserAnswerPageComponent } from './user-answer-page.component';

describe('UserAnswerPageComponent', () => {
  let component: UserAnswerPageComponent;
  let fixture: ComponentFixture<UserAnswerPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserAnswerPageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(UserAnswerPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
