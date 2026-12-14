import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { ViewCmd } from '../../service/view-cmd';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [FormsModule],
  selector: 'app-manage',
  styleUrl: './manage.css',
  templateUrl: './manage.html',
})
export class Manage {
    private viewCMD = inject(ViewCmd)
    private cdr = inject(ChangeDetectorRef)
    finishedBool = signal(false)
    viewModalDisplay = "none"
    itemModalDisplay = 'none'
    viewName = signal("")
    viewBack = signal("")
    viewNameNew = ""
    viewBackNew = ""
    currentView = signal<any>([1, "Placeholder"])
    viewList = signal<any>([1, "Placeholder"])
    async ngOnInit() {
        const data = await this.viewCMD.getAllViews()
        this.viewList.set(data)
        this.finishedBool.set(true)
        this.cdr.markForCheck()
        console.log(this.viewList)
    }
    returnViewName(view: Array<any>) {
        return view[1]
    }
    returnViewId(view: Array<any>) {
        return view[0]
    }
    async editModalView(view: Array<any>) {
        this.viewModalDisplay = 'block'
        this.currentView.set(view)
        this.viewName.set(view[1])
        let viewFull = await this.viewCMD.getView(view[0])
        this.viewBack.set(viewFull[2])
    }
    confirmView() {
        console.log(this.viewNameNew)
        console.log(this.viewBackNew)
        this.viewModalDisplay = 'none'
    }
    deleteView() {
        this.viewCMD.deleteView(this.currentView()[0])
    }
    cancel() {
        this.viewModalDisplay = 'none'
        this.itemModalDisplay = 'none'
    }
}
