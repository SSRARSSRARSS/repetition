import { Component, inject } from '@angular/core';
import { SideCmd, SideEntry } from '../../service/side-cmd';
import { ItemCmd } from '../../service/item-cmd';

@Component({
  imports: [],
  selector: 'app-side-list',
  styleUrl: './side-list.css',
  templateUrl: './side-list.html',
})
export class SideList {
    readonly sideCmd = inject(SideCmd)

    itemText(item: any): string {
        if (!item) return ""
        const types = ItemCmd.parseTypes(item.type)
        if (types.includes('img')) return "[image]"
        return item.item ?? ""
    }

    entryText(entry: SideEntry): string {
        const itemLabel = this.itemText(entry.item)
        const answer = entry.answer ?? ""
        const result =
            entry.correct === null
                ? "revealed"
                : entry.correct
                  ? "correct"
                  : "incorrect"
        return `${itemLabel} - ${answer} - ${result}`
    }
}
