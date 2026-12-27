use rusqlite::{Connection, OptionalExtension, Result, params};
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

    let conn = Connection::open(db_path)?;
    // needed so that deleting a category also deletes its items (ON DELETE CASCADE)
    conn.execute_batch("PRAGMA foreign_keys = ON;")?;
    Ok(conn)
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
pub fn update_view(
    app: &tauri::AppHandle,
    id: i64,
    name: String,
    background: String,
) -> Result<()> {
    let conn = get_connection(app)?;

    conn.execute(
        "UPDATE rcat SET name = ?2, background = ?3 WHERE id = ?1;",
        params![id, name, background],
    )?;

    Ok(())
}
pub fn del_view(app: &tauri::AppHandle, id: i64) -> Result<()> {
    let conn = get_connection(app)?;

    conn.execute("DELETE FROM rcat WHERE id = ?", params![id])?;

    Ok(())
}

#[derive(serde::Serialize)]
pub struct Item {
    pub id: i64,
    pub rcatid: i64,
    pub item: Option<String>,
    pub descriptor: Option<String>,
    #[serde(rename = "type")]
    pub item_type: String,
    pub answer: Option<String>,
    pub fanswers: String,
}

fn row_to_item(row: &rusqlite::Row) -> Result<Item> {
    Ok(Item {
        id: row.get(0)?,
        rcatid: row.get(1)?,
        item: row.get(2)?,
        descriptor: row.get(3)?,
        item_type: row.get(4)?,
        answer: row.get(5)?,
        fanswers: row.get(6)?,
    })
}

pub fn get_items(app: &tauri::AppHandle, rcatid: Option<i64>) -> Result<Vec<Item>> {
    let conn = get_connection(app)?;
    let mut stmt = conn.prepare(
        "SELECT id, rcatid, item, descriptor, type, answer, fanswers
         FROM ritems
         WHERE (?1 IS NULL OR rcatid = ?1)
         ORDER BY id;",
    )?;
    let rows = stmt.query_map(params![rcatid], row_to_item)?;
    rows.collect()
}
pub fn get_item(app: &tauri::AppHandle, id: i64) -> Result<Item> {
    let conn = get_connection(app)?;
    let mut stmt = conn.prepare(
        "SELECT id, rcatid, item, descriptor, type, answer, fanswers
         FROM ritems WHERE id = ?1 LIMIT 1;",
    )?;

    stmt.query_row([id], row_to_item)
}
pub fn get_random_item(app: &tauri::AppHandle, rcatid: i64) -> Result<Option<Item>> {
    let conn = get_connection(app)?;
    let mut stmt = conn.prepare(
        "SELECT id, rcatid, item, descriptor, type, answer, fanswers
         FROM ritems
         WHERE rcatid = ?1
         ORDER BY RANDOM()
         LIMIT 1;",
    )?;

    stmt.query_row([rcatid], row_to_item).optional()
}
pub fn add_item(
    app: &tauri::AppHandle,
    rcatid: i64,
    item: String,
    descriptor: String,
    item_type: String,
    answer: String,
    fanswers: String,
) -> Result<i64> {
    let conn = get_connection(app)?;

    conn.execute(
        "INSERT INTO ritems (rcatid, item, descriptor, type, answer, fanswers)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6);",
        params![rcatid, item, descriptor, item_type, answer, fanswers],
    )?;

    Ok(conn.last_insert_rowid())
}
pub fn update_item(
    app: &tauri::AppHandle,
    id: i64,
    rcatid: i64,
    item: String,
    descriptor: String,
    item_type: String,
    answer: String,
    fanswers: String,
) -> Result<()> {
    let conn = get_connection(app)?;

    conn.execute(
        "UPDATE ritems
         SET rcatid = ?2, item = ?3, descriptor = ?4, type = ?5, answer = ?6, fanswers = ?7
         WHERE id = ?1;",
        params![id, rcatid, item, descriptor, item_type, answer, fanswers],
    )?;

    Ok(())
}
pub fn del_item(app: &tauri::AppHandle, id: i64) -> Result<()> {
    let conn = get_connection(app)?;

    conn.execute("DELETE FROM ritems WHERE id = ?1;", params![id])?;

    Ok(())
}
