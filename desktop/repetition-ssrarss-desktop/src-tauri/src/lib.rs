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
fn update_view(
    app: tauri::AppHandle,
    id: i64,
    name: String,
    background: String,
) -> Result<(), String> {
    db::update_view(&app, id, name, background).map_err(|e| e.to_string())
}
#[tauri::command]
fn del_view(app: tauri::AppHandle, id: i64) -> Result<(), String> {
    db::del_view(&app, id).map_err(|e| e.to_string())
}
#[tauri::command]
fn get_items(
    app: tauri::AppHandle,
    rcatid: Option<i64>,
) -> Result<Vec<db::Item>, String> {
    db::get_items(&app, rcatid).map_err(|e| e.to_string())
}
#[tauri::command]
fn get_item(app: tauri::AppHandle, id: i64) -> Result<db::Item, String> {
    db::get_item(&app, id).map_err(|e| e.to_string())
}
#[tauri::command]
fn get_random_item(
    app: tauri::AppHandle,
    rcatid: i64,
) -> Result<Option<db::Item>, String> {
    db::get_random_item(&app, rcatid).map_err(|e| e.to_string())
}
#[tauri::command]
fn add_item(
    app: tauri::AppHandle,
    rcatid: i64,
    item: String,
    descriptor: String,
    item_type: String,
    answer: String,
    fanswers: String,
) -> Result<i64, String> {
    db::add_item(&app, rcatid, item, descriptor, item_type, answer, fanswers)
        .map_err(|e| e.to_string())
}
#[tauri::command]
fn update_item(
    app: tauri::AppHandle,
    id: i64,
    rcatid: i64,
    item: String,
    descriptor: String,
    item_type: String,
    answer: String,
    fanswers: String,
) -> Result<(), String> {
    db::update_item(&app, id, rcatid, item, descriptor, item_type, answer, fanswers)
        .map_err(|e| e.to_string())
}
#[tauri::command]
fn del_item(app: tauri::AppHandle, id: i64) -> Result<(), String> {
    db::del_item(&app, id).map_err(|e| e.to_string())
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
            update_view,
            del_view,
            get_items,
            get_item,
            get_random_item,
            add_item,
            update_item,
            del_item,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
