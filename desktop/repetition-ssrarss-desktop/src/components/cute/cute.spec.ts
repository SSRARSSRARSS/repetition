import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Cute } from './cute';

describe('Cute', () => {
  let component: Cute;
  let fixture: ComponentFixture<Cute>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Cute]
    })
      .compileComponents();

    fixture = TestBed.createComponent(Cute);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
