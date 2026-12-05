import { TestBed } from '@angular/core/testing';
import { ViewCmd } from './view-cmd';

describe('ViewCmd', () => {
  let service: ViewCmd;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ViewCmd);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
