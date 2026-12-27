import { ChangeDetectorRef, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ViewCmd } from '../../service/view-cmd';
import { ItemCmd, ITEM_TYPES } from '../../service/item-cmd';
import { imageSrc, looksLikeImage } from '../../service/image';

@Component({
  imports: [FormsModule],
  selector: 'app-add-item',
  styleUrl: './add-item.css',
  templateUrl: './add-item.html',
})
export class AddItem implements OnInit {
    private viewCMD = inject(ViewCmd)
    private itemCMD = inject(ItemCmd)
    private cdr = inject(ChangeDetectorRef)

    itemTypes = ITEM_TYPES
    viewList = signal<any[]>([])
    selectedCatId: number | null = null
    itemInp = ""
    descriptorInp = ""
    selectedTypes: string[] = []
    answerInp = ""
    fanswersInp = ""
    message = signal("")

    async ngOnInit() {
        const data = await this.viewCMD.getAllViews()
        this.viewList.set(data)
        if (data.length) {
            this.selectedCatId = this.returnViewId(data[0])
        }
        this.cdr.markForCheck()
    }

    returnViewName(view: Array<any>) {
        return view[1]
    }
    returnViewId(view: Array<any>) {
        return view[0]
    }

    isTypeSelected(type: string) {
        return this.selectedTypes.includes(type)
    }
    toggleType(type: string, event: Event) {
        const checked = (event.target as HTMLInputElement).checked
        if (checked) {
            if (!this.selectedTypes.includes(type)) {
                this.selectedTypes.push(type)
            }
        } else {
            this.selectedTypes = this.selectedTypes.filter(t => t !== type)
        }
    }
    onItemPaste(event: ClipboardEvent) {
        const text = event.clipboardData?.getData('text')
        if (!text || text.length <= 100000) return
        event.preventDefault()
        this.itemInp = text.trim()
        this.cdr.markForCheck()
    }
    onImageFileSelected(event: Event) {
        const input = event.target as HTMLInputElement
        const file = input.files?.[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = () => {
            this.itemInp = String(reader.result ?? "")
            input.value = ""
            this.cdr.markForCheck()
        }
        reader.readAsDataURL(file)
    }
    previewSrc() {
        return looksLikeImage(this.itemInp) ? imageSrc(this.itemInp) : ""
    }

    async addItem() {
        if (this.selectedCatId === null) {
            this.message.set("Select a category first")
            return
        }
        if (!this.itemInp.trim()) {
            this.message.set("Item is required")
            return
        }
        if (this.selectedTypes.length < 1 || this.selectedTypes.length > this.itemTypes.length) {
            this.message.set(`Choose between 1 and ${this.itemTypes.length} types`)
            return
        }

        try {
            await this.itemCMD.addItem(
                this.selectedCatId,
                this.itemInp.trim(),
                this.descriptorInp.trim(),
                [...this.selectedTypes],
                this.answerInp.trim(),
                this.fanswersInp,
            )
            this.message.set("Item added")
            this.itemInp = ""
            this.descriptorInp = ""
            this.selectedTypes = []
            this.answerInp = ""
            this.fanswersInp = ""
        } catch (err) {
            this.message.set(`Failed to add item: ${err}`)
        }
        this.cdr.markForCheck()
    }
}
