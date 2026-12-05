import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Mainpanel } from './mainpanel';

describe('Mainpanel', () => {
  let component: Mainpanel;
  let fixture: ComponentFixture<Mainpanel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Mainpanel]
    })
      .compileComponents();

    fixture = TestBed.createComponent(Mainpanel);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
