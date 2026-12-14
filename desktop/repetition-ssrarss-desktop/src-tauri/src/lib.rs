mod db;
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}
#[tauri::command]
fn get_all_views(app: tauri::AppHandle) -> Result<Vec<(i64, String)>, String> {
    db::get_all_views(&app).map_err(|e| e.to_string())
}
#[tauri::command]
fn get_view(app: tauri::AppHandle, id: i64) -> Result<(i64, String, String), String> {
    db::get_view(&app, id).map_err(|e| e.to_string())
}
#[tauri::command]
fn add_view(app: tauri::AppHandle, name: String, background: String) -> Result<(), String> {
    db::add_view(&app, name, background).map_err(|e| e.to_string())
}
#[tauri::command]
fn del_view(app: tauri::AppHandle, id: i64) -> Result<(), String> {
    db::del_view(&app, id).map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            db::init(app.handle()).expect("failure");
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_all_views,
            get_view,
            add_view,
            del_view,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
