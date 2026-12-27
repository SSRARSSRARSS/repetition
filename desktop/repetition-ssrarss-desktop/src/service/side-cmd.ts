import { Service, signal } from '@angular/core';

export interface SideEntry {
    item: any
    answer: string
    correct: boolean | null
}

@Service()
export class SideCmd {
    sideList = signal<SideEntry[]>([])
    addElement(el: SideEntry) {
        this.sideList.update(list => [...list, el])
    }
    getList() {
        return this.sideList().reverse()
    }
}
