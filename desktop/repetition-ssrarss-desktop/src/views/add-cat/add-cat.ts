import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ViewCmd } from '../../service/view-cmd';

@Component({
  imports: [FormsModule],
  selector: 'app-add-cat',
  styleUrl: './add-cat.css',
  templateUrl: './add-cat.html',
})
export class AddCat {
    private viewCMD = inject(ViewCmd)
    nameInp = ""
    bgInp = ""
    async addCategory() {
       console.log(await this.viewCMD.addView(this.nameInp, this.bgInp))
    }
}
