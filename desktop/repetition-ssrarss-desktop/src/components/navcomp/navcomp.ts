import { ChangeDetectorRef, Component, signal } from '@angular/core';
import { inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ViewCmd } from '../../service/view-cmd';
import { OnInit } from '@angular/core';

@Component({
  imports: [RouterLink,RouterLinkActive],
  selector: 'app-navcomp',
  styleUrl: './navcomp.css',
  templateUrl: './navcomp.html',
})
export class Navcomp {
    private cdr = inject(ChangeDetectorRef)
    viewList = signal<any>([1,"Placeholder"])
    constructor(private viewCmd: ViewCmd) { }
    finishedBool = signal(false)
    async ngOnInit() {
        const data = await this.viewCmd.getAllViews()
        this.viewList.set(data)
        this.finishedBool.set(true)
        this.cdr.markForCheck()
        console.log(this.viewList())
    }
    returnViewName(view: Array<any>) {
        return view[1]
    }
    returnViewId(view: Array<any>) {
        return view[0]
    }
}
