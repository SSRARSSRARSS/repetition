#!/usr/bin/env python3
"""Command line utility for the Repetition app SQLite database.

Reads and writes the same database used by the Tauri desktop app
(rcat = categories, ritems = repetition items). Output is JSON so that
automation/agents can consume it directly.
"""

from __future__ import annotations

import argparse
import json
import os
import platform
import sqlite3
import sys
from pathlib import Path
from typing import Any

APP_IDENTIFIER = "com.ssrarss.repetition-ssrarss-desktop"
VALID_ITEM_TYPES = ("typing", "choice", "reversible", "img")

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS rcat (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    background  TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS ritems (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    rcatid      INTEGER NOT NULL REFERENCES rcat(id) ON DELETE CASCADE,
    item        TEXT,
    descriptor  TEXT,
    type        TEXT NOT NULL DEFAULT '[]',
    answer      TEXT,
    fanswers    TEXT NOT NULL DEFAULT '[]'
);

CREATE INDEX IF NOT EXISTS idx_ritems_rcatid ON ritems(rcatid);
"""


class CliError(Exception):
    pass


def default_db_path() -> Path:
    env = os.environ.get("REPETITION_DB")
    if env:
        return Path(env).expanduser()

    system = platform.system()
    if system == "Darwin":
        base = Path.home() / "Library" / "Application Support"
    elif system == "Windows":
        appdata = os.environ.get("APPDATA")
        base = Path(appdata) if appdata else (Path.home() / "AppData" / "Roaming")
    else:
        xdg = os.environ.get("XDG_DATA_HOME")
        base = Path(xdg).expanduser() if xdg else (Path.home() / ".local" / "share")
    return base / APP_IDENTIFIER / "app.db"


def open_db(path: Path) -> sqlite3.Connection:
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path), timeout=5.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.executescript(SCHEMA_SQL)
    conn.commit()
    return conn


def parse_json_array(raw: Any) -> list:
    if raw is None or raw == "":
        return []
    try:
        value = json.loads(raw)
    except (TypeError, json.JSONDecodeError):
        return []
    if isinstance(value, list):
        return value
    return [value]


def parse_list_args(values: list[str] | None) -> list[str]:
    """Parse comma-separated or JSON array arguments into a list of strings."""
    result: list[str] = []
    for raw in values or []:
        text = raw.strip()
        if not text:
            continue
        if text.startswith("["):
            try:
                parsed = json.loads(text)
            except json.JSONDecodeError as exc:
                raise CliError(f"Invalid JSON array '{raw}': {exc}") from exc
            if not isinstance(parsed, list):
                raise CliError(f"Expected a JSON array, got: {raw}")
            result.extend(str(v).strip() for v in parsed)
        else:
            result.extend(part.strip() for part in text.split(","))
    return [v for v in result if v]


def parse_types(values: list[str] | None) -> list[str]:
    types: list[str] = []
    for raw in parse_list_args(values):
        value = raw.lower()
        if value not in VALID_ITEM_TYPES:
            allowed = ", ".join(VALID_ITEM_TYPES)
            raise CliError(f"Invalid type '{raw}'. Allowed types: {allowed}")
        if value not in types:
            types.append(value)
    if not types:
        raise CliError("At least one --type is required")
    return types


def category_to_dict(row: sqlite3.Row, item_count: int | None = None) -> dict[str, Any]:
    data: dict[str, Any] = {
        "id": row["id"],
        "name": row["name"],
        "background": parse_json_array(row["background"]),
    }
    if item_count is not None:
        data["itemCount"] = item_count
    return data


def item_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "rcatid": row["rcatid"],
        "item": row["item"],
        "descriptor": row["descriptor"],
        "type": parse_json_array(row["type"]),
        "answer": row["answer"],
        "fanswers": parse_json_array(row["fanswers"]),
    }


def get_category_by_id(conn: sqlite3.Connection, category_id: int) -> sqlite3.Row:
    row = conn.execute("SELECT * FROM rcat WHERE id = ?", (category_id,)).fetchone()
    if row is None:
        raise CliError(f"Category id {category_id} not found")
    return row


def resolve_category(conn: sqlite3.Connection, ref: str) -> sqlite3.Row:
    text = str(ref).strip()
    if not text:
        raise CliError("Category reference cannot be empty")
    if text.isdigit():
        return get_category_by_id(conn, int(text))

    rows = conn.execute(
        "SELECT * FROM rcat WHERE name = ? COLLATE NOCASE ORDER BY id", (text,)
    ).fetchall()
    if not rows:
        raise CliError(f"Category '{text}' not found")
    if len(rows) > 1:
        ids = ", ".join(str(row["id"]) for row in rows)
        raise CliError(
            f"Category name '{text}' is ambiguous (ids: {ids}); use an id instead"
        )
    return rows[0]


def get_item_by_id(conn: sqlite3.Connection, item_id: int) -> sqlite3.Row:
    row = conn.execute("SELECT * FROM ritems WHERE id = ?", (item_id,)).fetchone()
    if row is None:
        raise CliError(f"Item id {item_id} not found")
    return row


def read_item_file(path_text: str) -> str:
    path = Path(path_text).expanduser()
    try:
        return path.read_text(encoding="utf-8").strip()
    except OSError as exc:
        raise CliError(f"Cannot read item file '{path_text}': {exc}") from exc


def handle_categories(conn: sqlite3.Connection, args: argparse.Namespace) -> Any:
    if args.action == "list":
        rows = conn.execute(
            """
            SELECT c.id, c.name, c.background, COUNT(i.id) AS item_count
            FROM rcat c
            LEFT JOIN ritems i ON i.rcatid = c.id
            GROUP BY c.id
            ORDER BY c.id
            """
        ).fetchall()
        return [category_to_dict(row, row["item_count"]) for row in rows]

    if args.action == "get":
        row = resolve_category(conn, args.ref)
        count = conn.execute(
            "SELECT COUNT(*) FROM ritems WHERE rcatid = ?", (row["id"],)
        ).fetchone()[0]
        return category_to_dict(row, count)

    if args.action == "add":
        name = args.name.strip()
        if not name:
            raise CliError("Category name cannot be empty")
        background = (
            parse_list_args(args.background) if args.background is not None else []
        )
        cur = conn.execute(
            "INSERT INTO rcat (name, background) VALUES (?, ?)",
            (name, json.dumps(background, ensure_ascii=False)),
        )
        conn.commit()
        row = get_category_by_id(conn, int(cur.lastrowid))
        return category_to_dict(row, 0)

    if args.action == "update":
        row = get_category_by_id(conn, args.id)
        name = row["name"] if args.name is None else args.name.strip()
        if not name:
            raise CliError("Category name cannot be empty")
        if args.background is not None:
            background = parse_list_args(args.background)
        else:
            background = parse_json_array(row["background"])
        conn.execute(
            "UPDATE rcat SET name = ?, background = ? WHERE id = ?",
            (name, json.dumps(background, ensure_ascii=False), row["id"]),
        )
        conn.commit()
        updated = get_category_by_id(conn, row["id"])
        count = conn.execute(
            "SELECT COUNT(*) FROM ritems WHERE rcatid = ?", (row["id"],)
        ).fetchone()[0]
        return category_to_dict(updated, count)

    if args.action == "delete":
        row = get_category_by_id(conn, args.id)
        conn.execute("DELETE FROM rcat WHERE id = ?", (row["id"],))
        conn.commit()
        return {"deleted": True, "id": row["id"], "name": row["name"]}

    raise CliError(f"Unknown categories action: {args.action}")


def handle_items(conn: sqlite3.Connection, args: argparse.Namespace) -> Any:
    if args.action == "list":
        if args.limit is not None and args.limit < 0:
            raise CliError("--limit must be >= 0")
        if args.offset < 0:
            raise CliError("--offset must be >= 0")

        sql = "SELECT * FROM ritems"
        params: list[Any] = []
        if args.category is not None:
            category = resolve_category(conn, args.category)
            sql += " WHERE rcatid = ?"
            params.append(category["id"])
        sql += " ORDER BY id"

        rows = conn.execute(sql, params).fetchall()
        result = [item_to_dict(row) for row in rows]

        if args.type is not None:
            wanted = set(parse_types(args.type))
            result = [it for it in result if wanted.intersection(it["type"])]

        if args.offset:
            result = result[args.offset :]
        if args.limit is not None:
            result = result[: args.limit]
        return result

    if args.action == "get":
        return item_to_dict(get_item_by_id(conn, args.id))

    if args.action == "add":
        category = resolve_category(conn, args.category)
        if args.item_file is not None:
            item_text = read_item_file(args.item_file)
        else:
            item_text = (args.item or "").strip()
        if not item_text:
            raise CliError("--item or --item-file is required")
        descriptor = args.descriptor.strip() if args.descriptor else ""
        item_types = parse_types(args.type)
        answer = args.answer.strip() if args.answer else ""
        fanswers = parse_list_args(args.fanswers) if args.fanswers is not None else []

        cur = conn.execute(
            """
            INSERT INTO ritems (rcatid, item, descriptor, type, answer, fanswers)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                category["id"],
                item_text,
                descriptor,
                json.dumps(item_types, ensure_ascii=False),
                answer,
                json.dumps(fanswers, ensure_ascii=False),
            ),
        )
        conn.commit()
        return item_to_dict(get_item_by_id(conn, int(cur.lastrowid)))

    if args.action == "update":
        row = get_item_by_id(conn, args.id)

        if args.category is not None:
            rcatid = resolve_category(conn, args.category)["id"]
        else:
            rcatid = row["rcatid"]

        if args.item_file is not None:
            item_text = read_item_file(args.item_file)
            if not item_text:
                raise CliError("Item file cannot be empty")
        elif args.item is not None:
            item_text = args.item.strip()
            if not item_text:
                raise CliError("--item cannot be empty")
        else:
            item_text = row["item"]

        if args.descriptor is not None:
            descriptor = args.descriptor.strip()
        else:
            descriptor = row["descriptor"]

        if args.type is not None:
            item_types_json = json.dumps(parse_types(args.type), ensure_ascii=False)
        else:
            item_types_json = row["type"]

        answer = row["answer"] if args.answer is None else args.answer.strip()

        if args.fanswers is not None:
            fanswers_json = json.dumps(parse_list_args(args.fanswers), ensure_ascii=False)
        else:
            fanswers_json = row["fanswers"]

        conn.execute(
            """
            UPDATE ritems
            SET rcatid = ?, item = ?, descriptor = ?, type = ?, answer = ?, fanswers = ?
            WHERE id = ?
            """,
            (
                rcatid,
                item_text,
                descriptor,
                item_types_json,
                answer,
                fanswers_json,
                row["id"],
            ),
        )
        conn.commit()
        return item_to_dict(get_item_by_id(conn, row["id"]))

    if args.action == "delete":
        row = get_item_by_id(conn, args.id)
        conn.execute("DELETE FROM ritems WHERE id = ?", (row["id"],))
        conn.commit()
        return {"deleted": True, "id": row["id"]}

    if args.action == "random":
        category = resolve_category(conn, args.category)
        row = conn.execute(
            """
            SELECT * FROM ritems
            WHERE rcatid = ?
            ORDER BY RANDOM()
            LIMIT 1
            """,
            (category["id"],),
        ).fetchone()
        return item_to_dict(row) if row is not None else None

    raise CliError(f"Unknown items action: {args.action}")


def add_common_options(parser: argparse.ArgumentParser) -> None:
    parser.add_argument(
        "--db",
        default=argparse.SUPPRESS,
        help="Path to app.db (default: $REPETITION_DB or the app data directory).",
    )
    parser.add_argument(
        "--compact",
        action="store_true",
        default=argparse.SUPPRESS,
        help="Emit compact JSON instead of indented JSON.",
    )


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="repetition.py",
        description=(
            "Read and write categories/items in the Repetition app SQLite database. "
            "Output is JSON."
        ),
        epilog=(
            "Database path: --db PATH, else $REPETITION_DB, else the Tauri app "
            f"data directory for {APP_IDENTIFIER}."
        ),
    )
    parser.add_argument(
        "--db",
        default=None,
        help="Path to app.db (default: $REPETITION_DB or the app data directory).",
    )
    parser.add_argument(
        "--compact",
        action="store_true",
        help="Emit compact JSON instead of indented JSON.",
    )

    groups = parser.add_subparsers(dest="group", required=True, metavar="COMMAND")

    # --- categories ---
    categories = groups.add_parser(
        "categories",
        aliases=["cat"],
        help="List, read, add, update, or delete categories.",
    )
    cat_sub = categories.add_subparsers(
        dest="action", required=True, metavar="ACTION"
    )

    c_list = cat_sub.add_parser("list", help="List all categories with item counts.")
    add_common_options(c_list)

    c_get = cat_sub.add_parser("get", help="Get a category by id or exact name.")
    c_get.add_argument("ref", help="Category id or name.")
    add_common_options(c_get)

    c_add = cat_sub.add_parser("add", help="Add a category.")
    c_add.add_argument("name", help="Category name.")
    c_add.add_argument(
        "--background",
        action="append",
        metavar="TEXT",
        help="Comma-separated background strings or a JSON array. May be repeated.",
    )
    add_common_options(c_add)

    c_update = cat_sub.add_parser("update", help="Update a category by id.")
    c_update.add_argument("id", type=int, help="Category id.")
    c_update.add_argument("--name", help="New category name.")
    c_update.add_argument(
        "--background",
        action="append",
        metavar="TEXT",
        help="Comma-separated background strings or a JSON array. May be repeated.",
    )
    add_common_options(c_update)

    c_delete = cat_sub.add_parser(
        "delete", help="Delete a category by id (also deletes its items)."
    )
    c_delete.add_argument("id", type=int, help="Category id.")
    add_common_options(c_delete)

    # --- items ---
    items = groups.add_parser(
        "items",
        aliases=["item"],
        help="List, read, add, update, delete, or pick random items.",
    )
    items_sub = items.add_subparsers(dest="action", required=True, metavar="ACTION")

    i_list = items_sub.add_parser("list", help="List items, optionally filtered.")
    i_list.add_argument(
        "-c", "--category", help="Filter by category id or exact name."
    )
    i_list.add_argument(
        "--type",
        action="append",
        metavar="TYPE",
        help="Filter by type (comma-separated or repeated): typing, choice, reversible, img.",
    )
    i_list.add_argument("--limit", type=int, help="Maximum number of items to return.")
    i_list.add_argument(
        "--offset", type=int, default=0, help="Number of items to skip."
    )
    add_common_options(i_list)

    i_get = items_sub.add_parser("get", help="Get an item by id.")
    i_get.add_argument("id", type=int, help="Item id.")
    add_common_options(i_get)

    i_add = items_sub.add_parser("add", help="Add an item.")
    i_add.add_argument(
        "-c", "--category", required=True, help="Category id or exact name."
    )
    i_add.add_argument("--item", help="Item prompt/question text (or use --item-file).")
    i_add.add_argument(
        "--item-file",
        help="Read item prompt/question text (e.g. base64 image) from a file.",
    )
    i_add.add_argument(
        "--descriptor", default="", help="Optional descriptor/hint text (stored, not shown)."
    )
    i_add.add_argument(
        "--type",
        action="append",
        required=True,
        metavar="TYPE",
        help="Item type(s): typing, choice, reversible, img (comma-separated or repeated).",
    )
    i_add.add_argument("--answer", default="", help="Correct answer.")
    i_add.add_argument(
        "--fanswers",
        action="append",
        metavar="TEXT",
        help="False answers for choice mode (comma-separated or JSON array).",
    )
    add_common_options(i_add)

    i_update = items_sub.add_parser("update", help="Update an item by id.")
    i_update.add_argument("id", type=int, help="Item id.")
    i_update.add_argument("-c", "--category", help="New category id or exact name.")
    i_update.add_argument("--item", help="New prompt/question text.")
    i_update.add_argument(
        "--item-file",
        help="Read new prompt/question text (e.g. base64 image) from a file.",
    )
    i_update.add_argument("--descriptor", help="New descriptor text.")
    i_update.add_argument(
        "--type",
        action="append",
        metavar="TYPE",
        help="New type(s): typing, choice, reversible, img (comma-separated or repeated).",
    )
    i_update.add_argument("--answer", help="New correct answer.")
    i_update.add_argument(
        "--fanswers",
        action="append",
        metavar="TEXT",
        help="New false answers (comma-separated or JSON array).",
    )
    add_common_options(i_update)

    i_delete = items_sub.add_parser("delete", help="Delete an item by id.")
    i_delete.add_argument("id", type=int, help="Item id.")
    add_common_options(i_delete)

    i_random = items_sub.add_parser(
        "random", help="Return a random item from a category (or null if empty)."
    )
    i_random.add_argument(
        "-c", "--category", required=True, help="Category id or exact name."
    )
    add_common_options(i_random)

    return parser


def run(args: argparse.Namespace) -> Any:
    db_path = Path(args.db).expanduser() if args.db else default_db_path()
    conn = open_db(db_path)
    try:
        if args.group in ("categories", "cat"):
            return handle_categories(conn, args)
        if args.group in ("items", "item"):
            return handle_items(conn, args)
        raise CliError(f"Unknown command: {args.group}")
    finally:
        conn.close()


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        result = run(args)
    except CliError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    except sqlite3.Error as exc:
        print(f"database error: {exc}", file=sys.stderr)
        return 1

    if args.compact:
        print(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
    else:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
