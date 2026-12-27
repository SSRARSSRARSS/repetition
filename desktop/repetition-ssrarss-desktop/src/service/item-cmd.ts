import { Service } from '@angular/core';
import { invoke } from '@tauri-apps/api/core';

export const ITEM_TYPES = ['typing', 'choice', 'reversible', 'img'] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export interface RepItem {
    id: number
    rcatid: number
    item: string | null
    descriptor: string | null
    type: string
    answer: string | null
    fanswers: string
}

@Service()
export class ItemCmd {
    async getItems(rcatid?: number): Promise<RepItem[]> {
        return await invoke<RepItem[]>('get_items', { rcatid: rcatid ?? null })
    }
    async getItem(id: number): Promise<RepItem> {
        return await invoke<RepItem>('get_item', { id })
    }
    async getRandomItem(rcatid: number): Promise<RepItem | null> {
        return await invoke<RepItem | null>('get_random_item', { rcatid })
    }
    async addItem(
        rcatid: number,
        item: string,
        descriptor: string,
        types: string[],
        answer: string,
        fanswers: string,
    ): Promise<number> {
        return await invoke<number>('add_item', {
            rcatid,
            item,
            descriptor,
            itemType: JSON.stringify(types),
            answer,
            fanswers: JSON.stringify(ItemCmd.toList(fanswers)),
        })
    }
    async updateItem(
        id: number,
        rcatid: number,
        item: string,
        descriptor: string,
        types: string[],
        answer: string,
        fanswers: string,
    ): Promise<void> {
        await invoke('update_item', {
            id,
            rcatid,
            item,
            descriptor,
            itemType: JSON.stringify(types),
            answer,
            fanswers: JSON.stringify(ItemCmd.toList(fanswers)),
        })
    }
    async deleteItem(id: number): Promise<void> {
        await invoke('del_item', { id })
    }

    static toList(raw: string): string[] {
        return raw.split(',').map(s => s.trim()).filter(s => s.length > 0)
    }
    static parseList(raw: string | null): string[] {
        if (!raw) return []
        try {
            const parsed = JSON.parse(raw)
            return Array.isArray(parsed) ? parsed.map(String) : []
        } catch {
            return []
        }
    }
    static parseTypes(raw: string | null): ItemType[] {
        const list = ItemCmd.parseList(raw)
        return ITEM_TYPES.filter(t =>
            list.some(v => v.trim().toLowerCase() === t)
        )
    }
}
