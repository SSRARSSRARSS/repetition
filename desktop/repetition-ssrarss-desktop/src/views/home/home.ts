import { Component, DestroyRef, signal } from '@angular/core';
import { OnInit } from '@angular/core';
import { inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
@Component({
  imports: [],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {
    private destroyRef = inject(DestroyRef)
    chars = ['S','S','R','A',"SSRA","ARSS","SSRARSS"]
    charArr = signal<any>([])
    baseOpacity = signal(0.2)
    currDiviceer = signal(5)
    ngOnInit() {
        let tempArr = [];
        while (tempArr.length < 1000) {
            tempArr.push(this.chars[Math.floor(Math.random()*this.chars.length)])
        }
        this.charArr.set(tempArr)
    }
    constructor() {
        interval(500)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.baseOpacity.set(1-Math.random())
                this.currDiviceer.set(Math.floor(Math.random()*5+3))
            })
    }
    opacityVal(index: number) {
        return this.baseOpacity()+(index%this.currDiviceer())*0.1
    }

}
