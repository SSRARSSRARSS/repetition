use rusqlite::{Connection, Result, params};
use std::string::String;
use tauri::{AppHandle, Manager};

fn get_connection(app: &tauri::AppHandle) -> Result<Connection> {
    let app_data = app
        .path()
        .app_data_dir()
        .map_err(|e| rusqlite::Error::InvalidPath(e.to_string().into()))?;

    std::fs::create_dir_all(&app_data)
        .map_err(|_| rusqlite::Error::InvalidPath(app_data.clone()))?;

    let db_path = app_data.join("app.db");

    Connection::open(db_path)
}

pub fn init(app: &tauri::AppHandle) -> Result<()> {
    let conn = get_connection(app)?;

    // --- schema ---
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS rcat (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            name        TEXT NOT NULL,
            background  TEXT NOT NULL DEFAULT '[]'   -- JSON array text
        );

        CREATE TABLE IF NOT EXISTS ritems (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            rcatid      INTEGER NOT NULL REFERENCES rcat(id) ON DELETE CASCADE,
            item        TEXT,
            descriptor  TEXT,
            type        TEXT NOT NULL DEFAULT '[]',  -- JSON array text
            answer      TEXT,
            fanswers    TEXT NOT NULL DEFAULT '[]'   -- JSON array text
        );

        CREATE INDEX IF NOT EXISTS idx_ritems_rcatid ON ritems(rcatid);",
    )?;

    // --- seed example: name "Chinese", background = 写 / 中国 / 汉语 / 学习 / 学 ---
    let background = serde_json::to_string(&["写", "中国", "汉语", "学习", "学"])
        .map_err(|e| rusqlite::Error::ToSqlConversionFailure(Box::new(e)))?;

    conn.execute(
        "INSERT INTO rcat (name, background)
         SELECT ?1, ?2
         WHERE NOT EXISTS (SELECT 1 FROM rcat WHERE name = ?1);",
        params!["Chinese", background],
    )?;

    Ok(())
}

pub fn get_view(app: &tauri::AppHandle, id: i64) -> Result<(i64, String, String)> {
    let conn = get_connection(app)?;
    let mut stmt = conn.prepare("SELECT id, name, background FROM rcat WHERE id = ?1 LIMIT 1")?;

    let row = stmt.query_row([id], |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)))?;

    Ok(row)
}
pub fn get_all_views(app: &tauri::AppHandle) -> Result<Vec<(i64, String)>> {
    let conn = get_connection(app)?;
    let mut stmt = conn.prepare("SELECT id, name FROM rcat")?;
    let rows = stmt.query_map([], |row| Ok((row.get(0)?, row.get(1)?)))?;
    rows.collect()
}
pub fn add_view(app: &tauri::AppHandle, name: String, background: String) -> Result<()> {
    let conn = get_connection(app)?;

    conn.execute(
        "INSERT INTO rcat (name, background) VALUES (?1, ?2);",
        params![name, background],
    )?;

    Ok(())
}
pub fn del_view(app: &tauri::AppHandle, id: i64) -> Result<()> {
    let conn = get_connection(app)?;

    conn.execute("DELETE FROM rcat WHERE id = ?", params![id])?;

    Ok(())
}
