import { ChangeDetectorRef, Component, OnInit, inject, signal } from '@angular/core';
import { ViewCmd } from '../../service/view-cmd';
import { ItemCmd, ITEM_TYPES, RepItem } from '../../service/item-cmd';
import { imageSrc, looksLikeImage } from '../../service/image';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [FormsModule],
  selector: 'app-manage',
  styleUrl: './manage.css',
  templateUrl: './manage.html',
})
export class Manage implements OnInit {
    private viewCMD = inject(ViewCmd)
    private itemCMD = inject(ItemCmd)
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
    items = signal<RepItem[]>([])
    currentItemId = 0
    itemRcatId: number | null = null
    itemInp = ""
    descriptorInp = ""
    itemTypes = ITEM_TYPES
    selectedItemTypes: string[] = []
    answerInp = ""
    fanswersInp = ""
    itemMessage = signal("")
    confirmDisplay = 'none'
    confirmMessage = signal("")
    private confirmAction: (() => Promise<void>) | null = null

    async ngOnInit() {
        const data = await this.viewCMD.getAllViews()
        this.viewList.set(data)
        await this.loadItems()
        this.finishedBool.set(true)
        this.cdr.markForCheck()
    }

    private async loadItems() {
        const data = await this.itemCMD.getItems()
        this.items.set(data)
        this.cdr.markForCheck()
    }

    private truncate(text: string, max = 30): string {
        if (text.length <= max) return text
        return `${text.slice(0, max)}…`
    }

    returnViewName(view: Array<any>) {
        return this.truncate(view[1] ?? "")
    }
    returnViewId(view: Array<any>) {
        return view[0]
    }
    returnItemText(item: RepItem) {
        return this.truncate(item.item ?? "")
    }
    returnItemCategory(item: RepItem) {
        const found = this.viewList().find((view: Array<any>) => this.returnViewId(view) === item.rcatid)
        return found ? this.truncate(found[1] ?? "") : ""
    }

    async editModalView(view: Array<any>) {
        this.currentView.set(view)
        this.viewName.set(view[1])
        const viewFull = await this.viewCMD.getView(view[0])
        const backgrounds = ItemCmd.parseList(viewFull[2])
        this.viewBack.set(backgrounds.join(","))
        this.viewNameNew = viewFull[1]
        this.viewBackNew = backgrounds.join(",")
        this.viewModalDisplay = 'block'
        this.cdr.markForCheck()
    }
    async confirmView() {
        const id = this.currentView()[0]
        const name = this.viewNameNew.trim() || this.viewName()
        this.viewModalDisplay = 'none'
        await this.viewCMD.updateView(id, name, this.viewBackNew)
    }
    async deleteView() {
        const name = this.viewName()
        this.openConfirm(
            `Delete category "${name}" and all its items?`,
            async () => {
                this.viewModalDisplay = 'none'
                await this.viewCMD.deleteView(this.currentView()[0])
            },
        )
    }

    async editModalItem(item: RepItem) {
        const full = await this.itemCMD.getItem(item.id)
        this.currentItemId = full.id
        this.itemRcatId = full.rcatid
        this.itemInp = full.item ?? ""
        this.descriptorInp = full.descriptor ?? ""
        this.selectedItemTypes = ItemCmd.parseTypes(full.type)
        this.answerInp = full.answer ?? ""
        this.fanswersInp = ItemCmd.parseList(full.fanswers).join(",")
        this.itemMessage.set("")
        this.itemModalDisplay = 'block'
        this.cdr.markForCheck()
    }
    isItemTypeSelected(type: string) {
        return this.selectedItemTypes.includes(type)
    }
    toggleItemType(type: string, event: Event) {
        const checked = (event.target as HTMLInputElement).checked
        if (checked) {
            if (!this.selectedItemTypes.includes(type)) {
                this.selectedItemTypes.push(type)
            }
        } else {
            this.selectedItemTypes = this.selectedItemTypes.filter(t => t !== type)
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
    async confirmItem() {
        if (!this.currentItemId || this.itemRcatId === null) return
        if (this.selectedItemTypes.length < 1 || this.selectedItemTypes.length > this.itemTypes.length) {
            this.itemMessage.set(`Choose between 1 and ${this.itemTypes.length} types`)
            return
        }
        try {
            await this.itemCMD.updateItem(
                this.currentItemId,
                this.itemRcatId,
                this.itemInp.trim(),
                this.descriptorInp.trim(),
                [...this.selectedItemTypes],
                this.answerInp.trim(),
                this.fanswersInp,
            )
            this.itemModalDisplay = 'none'
            this.itemMessage.set("")
            await this.loadItems()
        } catch (err) {
            this.itemMessage.set(`Failed to update item: ${err}`)
        }
    }
    async deleteItem() {
        if (!this.currentItemId) return
        const name = this.itemInp.trim() || "this item"
        this.openConfirm(`Delete item "${name}"?`, async () => {
            try {
                await this.itemCMD.deleteItem(this.currentItemId)
                this.itemModalDisplay = 'none'
                await this.loadItems()
            } catch (err) {
                console.error(err)
            }
        })
    }

    private openConfirm(message: string, action: () => Promise<void>) {
        this.confirmMessage.set(message)
        this.confirmAction = action
        this.confirmDisplay = 'block'
        this.cdr.markForCheck()
    }
    async confirmDelete() {
        const action = this.confirmAction
        this.confirmAction = null
        this.confirmDisplay = 'none'
        if (!action) return
        try {
            await action()
        } catch (err) {
            console.error(err)
        }
    }
    cancelDelete() {
        this.confirmAction = null
        this.confirmDisplay = 'none'
    }

    cancel() {
        this.viewModalDisplay = 'none'
        this.itemModalDisplay = 'none'
    }
}
