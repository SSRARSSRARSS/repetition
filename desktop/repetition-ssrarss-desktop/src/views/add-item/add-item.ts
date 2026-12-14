import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ViewCmd } from '../../service/view-cmd';

@Component({
  imports: [FormsModule],
  selector: 'app-add-item',
  styleUrl: './add-item.css',
  templateUrl: './add-item.html',
})
export class AddItem {
    private viewCMD = inject(ViewCmd)
    itemInp = ""
    secInp = ""
    async addItem() {
       console.log(await this.viewCMD.addView(this.itemInp, this.secInp))
    }
}
