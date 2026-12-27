import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { ViewCmd } from '../../service/view-cmd';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-category',
  styleUrl: './category.css',
  templateUrl: './category.html',
})
export class Category implements OnInit {
    private viewCmd = inject(ViewCmd)
    private destroyRef = inject(DestroyRef)
    private route = inject(ActivatedRoute)

    title = signal("Placeholder")
    chars: string[] = ['S','S','R','A']
    charArr = signal<string[]>([])
    baseOpacity = signal(0.2)
    currDiviceer = signal(5)
    categoryId = signal(1)

    constructor() {
        interval(500)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.baseOpacity.set(1 - Math.random())
                this.currDiviceer.set(Math.floor(Math.random() * 5 + 3))
            })
    }

    ngOnInit(): void {
        this.route.paramMap
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(params => {
                const id = parseInt(params.get('id') ?? '1', 10)
                this.loadView(id)
            })
    }

    private async loadView(id: number): Promise<void> {
        this.categoryId.set(id)
        const returnArr = await this.viewCmd.getView(id)
        this.title.set(returnArr[1])
        this.chars = JSON.parse(returnArr[2])

        if (!this.chars.length) {
            this.charArr.set([])
            return
        }

        const tempArr: string[] = []
        while (tempArr.length < 1000) {
            tempArr.push(this.chars[Math.floor(Math.random() * this.chars.length)])
        }
        this.charArr.set(tempArr)
    }

    opacityVal(index: number) {
        return this.baseOpacity() + (index % this.currDiviceer()) * 0.1
    }
}
