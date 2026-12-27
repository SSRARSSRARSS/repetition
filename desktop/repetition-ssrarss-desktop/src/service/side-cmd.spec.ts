import { TestBed } from '@angular/core/testing';
import { SideCmd } from './side-cmd';

describe('SideCmd', () => {
  let service: SideCmd;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SideCmd);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
