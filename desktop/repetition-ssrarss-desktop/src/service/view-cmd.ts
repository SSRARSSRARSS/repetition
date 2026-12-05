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
}
