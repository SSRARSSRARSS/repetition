import { Component, DestroyRef, signal } from '@angular/core';
import { OnInit } from '@angular/core';
import { inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { ViewCmd } from '../../service/view-cmd';
import { ActivatedRoute } from '@angular/router';

@Component({
  imports: [],
  selector: 'app-category',
  styleUrl: './category.css',
  templateUrl: './category.html',
})
export class Category {
    private viewCmd = inject(ViewCmd)
    title = signal("Placeholder")
    private destroyRef = inject(DestroyRef)
    private route = inject(ActivatedRoute)
    chars = ['S','S','R','A']
    charArr = signal<any>([])
    baseOpacity = signal(0.2)
    currDiviceer = signal(5)
    async ngOnInit() {
        console.log(this.route.snapshot.paramMap.get('id'))
        let id = parseInt(this.route.snapshot.paramMap.get('id') ?? "1")
        console.log(id)
        let returnArr = await this.viewCmd.getView(id)
        this.title.set(returnArr[1])
        this.chars = JSON.parse(returnArr[2])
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
