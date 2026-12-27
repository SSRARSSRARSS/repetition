import { Service, signal } from '@angular/core';
import { invoke } from '@tauri-apps/api/core';

@Service()
export class ViewCmd {
    async getAllViews(): Promise<Array<any>>{
        return await invoke('get_all_views')
    }
    async getView(id: number): Promise<Array<any>>{
        return await invoke('get_view',{id})
    }
    async addView(name: String, background: String): Promise<boolean>{
        let nameToAdd = name.normalize()
        let bgToAdd = JSON.stringify(background.split(","))
        console.log(bgToAdd)
        let val = await invoke('add_view', { name:nameToAdd, background:bgToAdd })
        console.log(val)
        window.location.reload()
        return true
    }
    async updateView(id: number, name: String, background: String): Promise<boolean>{
        let nameToUpdate = name.normalize()
        let bgToUpdate = JSON.stringify(
            background.split(",").map(s => s.trim()).filter(s => s.length > 0)
        )
        await invoke('update_view', { id, name: nameToUpdate, background: bgToUpdate })
        window.location.reload()
        return true
    }
    async deleteView(id: number): Promise<boolean>{
        console.log(id)
        let val = await invoke('del_view', { id: id })
        window.location.reload()
        return true
    }
}
